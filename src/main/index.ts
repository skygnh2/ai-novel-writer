import { app, BrowserWindow, ipcMain } from 'electron';
import path from 'path';
import fs from 'fs';

let mainWindow: BrowserWindow | null = null;
let projectDir: string | null = null;
let heartbeatTimer: NodeJS.Timeout | null = null;

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1400, height: 900, minWidth: 1000, minHeight: 600,
    webPreferences: { nodeIntegration: false, contextIsolation: true, preload: path.join(__dirname, 'preload.js') },
    title: 'InkForge', backgroundColor: '#1a1b2e'
  });
  if (process.env.ELECTRON_DEV === 'true') {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
  }
  mainWindow.on('closed', () => { mainWindow = null; });
  registerAllIPC();
}

function isPathSafe(filePath: string): boolean {
  if (!projectDir) return false;
  return path.resolve(filePath).startsWith(path.resolve(projectDir));
}

function registerAllIPC(): void {
  // File ops
  ipcMain.handle('file:read', (_e, p: string) => {
    if (!isPathSafe(p)) throw new Error('Access denied');
    return fs.readFileSync(p, 'utf-8');
  });
  ipcMain.handle('file:write', (_e, p: string, c: string) => {
    if (!isPathSafe(p)) throw new Error('Access denied');
    const dir = path.dirname(p);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(p, c, 'utf-8');
    return true;
  });
  ipcMain.handle('file:edit', (_e, p: string, old: string, nw: string) => {
    if (!isPathSafe(p)) throw new Error('Access denied');
    let c = fs.readFileSync(p, 'utf-8');
    c = c.split(old).join(nw);
    fs.writeFileSync(p, c, 'utf-8');
    return true;
  });
  ipcMain.handle('file:listDir', (_e, p: string) => {
    if (!fs.existsSync(p)) return [];
    return fs.readdirSync(p, { withFileTypes: true }).map(i => ({
      name: i.name, isDirectory: i.isDirectory(), path: path.join(p, i.name)
    }));
  });
  ipcMain.handle('file:exists', (_e, p: string) => fs.existsSync(p));
  ipcMain.handle('file:countChars', (_e, p: string) => {
    const c = fs.readFileSync(p, 'utf-8');
    const m = c.match(/[\u4e00-\u9fff]/g);
    return m ? m.length : 0;
  });

  // Project
  ipcMain.handle('project:create', (_e, name: string, workDir: string) => {
    const proj = path.join(workDir, name);
    ['_standards', 'settings/characters', 'outline', 'volumes', 'details', 'chapters/vol1', 'qc-reports', 'progress', 'illustrations', 'drafts'].forEach(d => {
      const full = path.join(proj, d);
      if (!fs.existsSync(full)) fs.mkdirSync(full, { recursive: true });
    });
    fs.writeFileSync(path.join(proj, 'project.json'), JSON.stringify({ name, createdAt: new Date().toISOString() }, null, 2), 'utf-8');
    fs.writeFileSync(path.join(proj, 'progress/progress.md'), `# Progress\n\nProject: ${name}\nStatus: Pending\n`, 'utf-8');
    fs.writeFileSync(path.join(proj, 'progress/task.md'), `# Task\n\n(Waiting for input)\n`, 'utf-8');
    projectDir = proj;
    return proj;
  });
  ipcMain.handle('project:load', (_e, p: string) => { projectDir = p; return p; });
  ipcMain.handle('project:getDir', () => projectDir);

  // LLM
  ipcMain.handle('llm:call', async (_e, config: any, messages: any[]) => {
    const { baseUrl, apiKey, model, temperature = 0.7, maxTokens = 4096 } = config;
    let url = baseUrl.replace(/\/+$/, '');
    if (!url.endsWith('/v1')) url += '/v1';
    url += '/chat/completions';
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
      body: JSON.stringify({ model, messages, temperature, max_tokens: maxTokens })
    });
    if (!response.ok) throw new Error(`LLM API error: ${response.status}`);
    const data = await response.json() as any;
    return { content: data.choices?.[0]?.message?.content ?? '', usage: data.usage };
  });

  ipcMain.handle('llm:listModels', async (_e, config: any) => {
    const { baseUrl, apiKey } = config;
    let url = baseUrl.replace(/\/+$/, '');
    if (!url.endsWith('/v1')) url += '/v1';
    url += '/models';
    const response = await fetch(url, { headers: { 'Authorization': `Bearer ${apiKey}` } });
    if (!response.ok) throw new Error(`Models API error: ${response.status}`);
    const data = await response.json() as any;
    return data.data?.map((m: any) => ({ id: m.id, name: m.name || m.id })) ?? [];
  });

  // Settings
  const settingsPath = path.join(app.getPath('userData'), 'settings.json');

  ipcMain.handle('settings:get', () => {
    try {
      if (fs.existsSync(settingsPath)) return JSON.parse(fs.readFileSync(settingsPath, 'utf-8'));
    } catch {}
    return { defaultWorkDir: 'D:\\小说', heartbeat: { enabled: true, intervalMinutes: 30 }, providers: [], proxyLines: [] };
  });

  ipcMain.handle('settings:set', (_e, s: any) => {
    const dir = path.dirname(settingsPath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(settingsPath, JSON.stringify(s, null, 2), 'utf-8');
    return true;
  });

  // Chat persistence
  ipcMain.handle('chat:save', (_e, sessionId: string, messages: any[]) => {
    if (!projectDir) throw new Error('No project');
    const dir = path.join(projectDir, 'progress/chats');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const fp = path.join(dir, `${sessionId}.json`);
    let existing: any[] = [];
    if (fs.existsSync(fp)) existing = JSON.parse(fs.readFileSync(fp, 'utf-8'));
    existing.push(...messages);
    let content = JSON.stringify(existing, null, 2);
    while (Buffer.byteLength(content, 'utf-8') > 5 * 1024 * 1024 && existing.length > 1) {
      existing.shift();
      content = JSON.stringify(existing, null, 2);
    }
    fs.writeFileSync(fp, content, 'utf-8');
    return true;
  });

  ipcMain.handle('chat:load', (_e, sessionId: string) => {
    if (!projectDir) return [];
    const fp = path.join(projectDir, 'progress/chats', `${sessionId}.json`);
    if (!fs.existsSync(fp)) return [];
    return JSON.parse(fs.readFileSync(fp, 'utf-8'));
  });

  // Heartbeat
  ipcMain.handle('heartbeat:start', (_e, intervalMin: number) => {
    if (heartbeatTimer) clearInterval(heartbeatTimer);
    heartbeatTimer = setInterval(() => { mainWindow?.webContents.send('heartbeat:tick'); }, intervalMin * 60 * 1000);
    return true;
  });
  ipcMain.handle('heartbeat:stop', () => {
    if (heartbeatTimer) { clearInterval(heartbeatTimer); heartbeatTimer = null; }
    return true;
  });
  ipcMain.handle('heartbeat:status', () => ({ running: !!heartbeatTimer }));

  // Agent chat
  ipcMain.handle('agent:chat', async (_e, params: { agentId: string; text: string; modelConfig?: any }) => {
    try {
      const { agentId, text, modelConfig } = params;
      if (!modelConfig || !modelConfig.baseUrl) {
        return { content: `[${agentId}] Please configure a model provider in settings.`, usage: undefined };
      }
      const messages = [
        { role: 'system', content: getAgentSystemPrompt(agentId) },
        { role: 'user', content: text }
      ];
      let url = modelConfig.baseUrl.replace(/\/+$/, '');
      if (!url.endsWith('/v1')) url += '/v1';
      url += '/chat/completions';
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${modelConfig.apiKey}` },
        body: JSON.stringify({ model: modelConfig.model, messages, temperature: 0.7, max_tokens: 4096 })
      });
      if (!response.ok) {
        const errText = await response.text().catch(() => 'unknown');
        return { content: `[${agentId}] API error ${response.status}: ${errText.substring(0, 200)}`, usage: undefined };
      }
      const data = await response.json() as any;
      return { content: data.choices?.[0]?.message?.content ?? '', usage: data.usage };
    } catch (err: any) {
      return { content: `[${params?.agentId || 'unknown'}] Error: ${err.message}`, usage: undefined };
    }
  });
}

function getAgentSystemPrompt(agentId: string): string {
  const prompts: Record<string, string> = {
    orchestrator: 'You are the orchestrator agent for a novel writing project. Your job is to receive user requirements, break them into subtasks (writing/QC), control the workflow (chapter serialization, QC loops), verify QC scores (calculate yourself), and issue modification instructions. Keep replies concise and structured.',
    writer: 'You are the writer agent for a novel writing project. Your job is to write novel chapters based on outlines, volume outlines, detailed outlines, and previous text. You must strictly follow the outline and not add or remove content. Output writing analysis and three-element dials before writing. Self-check against the writing style guide after writing. Reply with the complete creative content.',
    qc: 'You are the QC agent for a novel writing project. Your job is to read the full text, check against the outline, and generate a QC report using a 5-dimension scoring system (word count/AI-taste/logic continuity/repetition/template, total score 10, passing threshold >= 9.2). Reply with a complete QC report (scores per dimension, issue analysis, P0/P1/P2 issues, verdict).'
  };
  return prompts[agentId] || 'You are an assistant for a novel writing project.';
}

// App Lifecycle
app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
