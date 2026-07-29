import { contextBridge, ipcRenderer } from 'electron';

const electronAPI = {
  // Test
  testPing: () => ipcRenderer.invoke('test:ping'),

  // File operations
  readFile: (path: string) => ipcRenderer.invoke('file:read', path),
  writeFile: (path: string, content: string) => ipcRenderer.invoke('file:write', path, content),
  editFile: (path: string, oldText: string, newText: string) => ipcRenderer.invoke('file:edit', path, oldText, newText),
  listDir: (path: string) => ipcRenderer.invoke('file:listDir', path),
  fileExists: (path: string) => ipcRenderer.invoke('file:exists', path),
  countChars: (path: string) => ipcRenderer.invoke('file:countChars', path),

  // Project
  createProject: (name: string, workDir: string) => ipcRenderer.invoke('project:create', name, workDir),
  loadProject: (path: string) => ipcRenderer.invoke('project:load', path),
  getProjectDir: () => ipcRenderer.invoke('project:getDir'),

  // LLM
  callLLM: (config: any, messages: any[]) => ipcRenderer.invoke('llm:call', config, messages),
  listModels: (config: any) => ipcRenderer.invoke('llm:listModels', config),

  // Agent
  agentChat: (params: any) => ipcRenderer.invoke('agent:chat', params),

  // Settings
  getSettings: () => ipcRenderer.invoke('settings:get'),
  setSettings: (settings: any) => ipcRenderer.invoke('settings:set', settings),

  // Chat persistence
  saveChat: (sessionId: string, messages: any[]) => ipcRenderer.invoke('chat:save', sessionId, messages),
  loadChat: (sessionId: string) => ipcRenderer.invoke('chat:load', sessionId),

  // Heartbeat
  startHeartbeat: (interval: number) => ipcRenderer.invoke('heartbeat:start', interval),
  stopHeartbeat: () => ipcRenderer.invoke('heartbeat:stop'),
  getHeartbeatStatus: () => ipcRenderer.invoke('heartbeat:status'),
  onHeartbeatTick: (callback: () => void) => ipcRenderer.on('heartbeat:tick', callback),
};

contextBridge.exposeInMainWorld('electronAPI', electronAPI);