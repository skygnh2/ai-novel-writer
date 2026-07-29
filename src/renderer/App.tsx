import React, { useState, useCallback, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import ChatArea from './components/ChatArea';
import RightPanel from './components/RightPanel';
import SettingsModal from './components/SettingsModal';
import NewProjectModal from './components/NewProjectModal';
import './App.css';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export interface ChatMessage {
  id: string;
  sender: string;
  content: string;
  timestamp: number;
  status?: string;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
declare global { interface Window { electronAPI: any; } }

function App() {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [newProjectOpen, setNewProjectOpen] = useState(false);
  const [activeChat, setActiveChat] = useState('group');
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [projectDir, setProjectDir] = useState<string | null>(null);
  const [projectName, setProjectName] = useState('');
  const [settings, setSettings] = useState<any>({ providers: [], heartbeat: { enabled: true, intervalMinutes: 30 }, codeExecutionEnabled: false, defaultWorkDir: 'D:\\小说' });
  const [providers, setProviders] = useState<any[]>([]);

  // 群聊消息
  const [groupMessages, setGroupMessages] = useState<any[]>([
    { id: 'sys-1', sender: 'system', content: '欢迎使用墨工坊！请先创建或打开一个小说项目。', timestamp: Date.now() }
  ]);

  // Agent 独立会话消息
  const [agentMessages, setAgentMessages] = useState<Record<string, any[]>>({
    orchestrator: [], writer: [], qc: [],
  });

  // 每个Agent的模型/代理选择
  const [agentSelections, setAgentSelections] = useState<Record<string, { model: string; proxy: string }>>({
    orchestrator: { model: '', proxy: 'direct' },
    writer: { model: '', proxy: 'direct' },
    qc: { model: '', proxy: 'direct' },
  });

  const currentMessages = activeChat === 'group' ? groupMessages : agentMessages[activeChat] || [];

  // 支持函数式更新 (prev => newValue) 和直接赋值 (newValue) 两种用法
  const setCurrentMessages = (msgsOrFn: any) => {
    if (activeChat === 'group') {
      if (typeof msgsOrFn === 'function') {
        setGroupMessages(prev => msgsOrFn(prev));
      } else {
        setGroupMessages(msgsOrFn);
      }
    } else {
      if (typeof msgsOrFn === 'function') {
        setAgentMessages(prev => ({ ...prev, [activeChat]: msgsOrFn(prev[activeChat] || []) }));
      } else {
        setAgentMessages(prev => ({ ...prev, [activeChat]: msgsOrFn }));
      }
    }
  };

  const updateAgentSelection = (agentId: string, selection: { model: string; proxy: string }) => {
    setAgentSelections(prev => ({ ...prev, [agentId]: selection }));
  };

  // 加载设置（包括 agentSelections 持久化）
  useEffect(() => {
    window.electronAPI?.getSettings?.().then((s: any) => {
      if (s) {
        setSettings(s);
        setProviders(s.providers || []);
        // 恢复 Agent 模型/代理选择
        if (s.agentSelections) {
          setAgentSelections(prev => ({ ...prev, ...s.agentSelections }));
        }
      }
    }).catch(() => {});
  }, []);

  // 持久化 agentSelections：每次变化时自动保存到设置文件
  useEffect(() => {
    const updated = { ...settings, agentSelections };
    window.electronAPI?.setSettings?.(updated).catch(() => {});
  }, [agentSelections]);

  const getModelConfig = useCallback((agentId: string): any => {
    const agentSetting = agentSelections[agentId];
    if (agentSetting?.model) {
      const parts = agentSetting.model.split(':');
      if (parts.length === 2) {
        const provider = providers.find(p => p.id === parts[0]);
        if (provider) return { baseUrl: provider.baseUrl, apiKey: provider.apiKey, model: parts[1] };
      }
    }
    // 自动使用第一个可用的 provider + 模型
    for (const p of providers) {
      if (p.enabled && p.models?.length > 0) {
        const m = p.models.find((m: any) => m.enabled);
        if (m) return { baseUrl: p.baseUrl, apiKey: p.apiKey, model: m.id };
      }
    }
    return null;
  }, [providers, agentSelections]);

  const handleNewProject = useCallback(async (name: string, workDir: string) => {
    try {
      const dir = await window.electronAPI.createProject(name, workDir);
      setProjectDir(dir);
      setProjectName(name);
      setNewProjectOpen(false);
      setGroupMessages([{ id: 'sys-2', sender: 'system', content: `项目「${name}」已创建，工作目录：${dir}`, timestamp: Date.now() }]);
    } catch (err: any) { alert('创建项目失败: ' + err.message); }
  }, []);

  const handleSaveSettings = (newSettings: any) => {
    // 合并 agentSelections 到设置中，确保不被覆盖
    const merged = { ...newSettings, agentSelections };
    setSettings(merged);
    setProviders(newSettings.providers || []);
    window.electronAPI?.setSettings?.(merged).catch(() => {});
  };

  const handleOpenProject = async () => {
    const dir = await window.electronAPI?.getProjectDir?.();
    if (dir) {
      setProjectDir(dir);
      const name = dir.split(/[/\\]/).pop() || '未命名';
      setProjectName(name);
      setGroupMessages([{ id: 'sys-3', sender: 'system', content: `已加载项目：${name}（${dir}）`, timestamp: Date.now() }]);
    } else {
      alert('请先创建或打开一个项目');
    }
  };

  const handleSendMessage = useCallback(async (text: string) => {
    console.log('[handleSendMessage] called, activeChat:', activeChat, 'text:', text);
    const userMsg = { id: `user-${Date.now()}`, sender: 'user', content: text, timestamp: Date.now(), status: 'done' };
    setCurrentMessages((prev: any[]) => {
      console.log('[handleSendMessage] adding userMsg, prev count:', prev?.length);
      return [...(prev || []), userMsg];
    });

    try {
      if (activeChat === 'group') {
        const mentionMatch = text.match(/@(写作|质检|调度)Agent/);
        if (mentionMatch) {
          const agentId = mentionMatch[1] === '写作' ? 'writer' : mentionMatch[1] === '质检' ? 'qc' : 'orchestrator';
          const modelConfig = getModelConfig(agentId);
          if (!modelConfig) {
            setCurrentMessages((prev: any[]) => [...prev, { id: `sys-${Date.now()}`, sender: 'system', content: `请先在设置中配置模型提供商`, timestamp: Date.now() }]);
            return;
          }
          const thinkingMsg = { id: `thinking-${Date.now()}`, sender: agentId, content: '思考中...', timestamp: Date.now(), status: 'sending' };
          setCurrentMessages((prev: any[]) => [...prev, thinkingMsg]);
          try {
            const result = await window.electronAPI.agentChat({ agentId, text: text.replace(/@\S+Agent/g, '').trim(), modelConfig });
            const reply = result?.content || '（无响应）';
            setCurrentMessages((prev: any[]) => prev.map((m: any) => m.id === thinkingMsg.id ? { ...m, content: reply, status: 'done' } : m));
          } catch (err: any) {
            setCurrentMessages((prev: any[]) => prev.map((m: any) => m.id === thinkingMsg.id ? { ...m, content: `错误: ${err.message || String(err)}`, status: 'error' } : m));
          }
        }
      } else {
        const agentId = activeChat;
        const modelConfig = getModelConfig(agentId);
        if (!modelConfig) {
          setCurrentMessages((prev: any[]) => [...prev, { id: `sys-${Date.now()}`, sender: 'system', content: `请先在设置中配置模型提供商`, timestamp: Date.now() }]);
          return;
        }
        const thinkingMsg = { id: `thinking-${Date.now()}`, sender: agentId, content: '思考中...', timestamp: Date.now(), status: 'sending' };
        setCurrentMessages((prev: any[]) => [...prev, thinkingMsg]);
        try {
          const result = await window.electronAPI.agentChat({ agentId, text, modelConfig });
          const reply = result?.content || '（无响应）';
          setCurrentMessages((prev: any[]) => prev.map((m: any) => m.id === thinkingMsg.id ? { ...m, content: reply, status: 'done' } : m));
        } catch (err: any) {
          setCurrentMessages((prev: any[]) => prev.map((m: any) => m.id === thinkingMsg.id ? { ...m, content: `错误: ${err.message || String(err)}`, status: 'error' } : m));
        }
      }
    } catch (err: any) {
      console.error('[App] error:', err);
      setCurrentMessages((prev: any[]) => [...prev, { id: `err-${Date.now()}`, sender: 'system', content: `系统错误: ${err.message || String(err)}`, timestamp: Date.now() }]);
    }
  }, [activeChat, getModelConfig, setCurrentMessages]);

  return (
    <div className="app" onClick={() => setActiveMenu(null)}>
      <div className="topbar">
        <div className="topbar-brand"><span className="logo">📖</span><span>墨工坊</span></div>
        <div className="topbar-menu">
          <div className="topbar-menu-item" onClick={(e) => { e.stopPropagation(); setActiveMenu(activeMenu === 'file' ? null : 'file'); }}>
            文件
            {activeMenu === 'file' && (
              <div className="topbar-dropdown">
                <div className="dropdown-item" onClick={() => { setNewProjectOpen(true); setActiveMenu(null); }}>📄 新建项目</div>
                <div className="dropdown-item" onClick={() => { handleOpenProject(); setActiveMenu(null); }}>📂 打开项目</div>
                <div className="dropdown-divider" />
                <div className="dropdown-item" onClick={() => { setSettingsOpen(true); setActiveMenu(null); }}>⚙️ 设置</div>
              </div>
            )}
          </div>
          <div className="topbar-menu-item" onClick={(e) => { e.stopPropagation(); setActiveMenu(activeMenu === 'project' ? null : 'project'); }}>
            项目
            {activeMenu === 'project' && (
              <div className="topbar-dropdown">
                <div className="dropdown-item disabled">📋 项目大纲</div>
                <div className="dropdown-item disabled">📝 章节管理</div>
                <div className="dropdown-item disabled">📊 进度总览</div>
                <div className="dropdown-divider" />
                <div className="dropdown-item disabled">💾 导出项目</div>
              </div>
            )}
          </div>
          <div className="topbar-menu-item" onClick={(e) => { e.stopPropagation(); setActiveMenu(activeMenu === 'view' ? null : 'view'); }}>
            视图
            {activeMenu === 'view' && (
              <div className="topbar-dropdown">
                <div className="dropdown-item" onClick={() => { window.location.reload(); setActiveMenu(null); }}>🔄 刷新页面</div>
                <div className="dropdown-item" onClick={() => { window.electronAPI?.openDevTools?.(); setActiveMenu(null); }}>🛠️ 开发者工具</div>
              </div>
            )}
          </div>
          <div className="topbar-menu-item" onClick={(e) => { e.stopPropagation(); setActiveMenu(activeMenu === 'help' ? null : 'help'); }}>
            帮助
            {activeMenu === 'help' && (
              <div className="topbar-dropdown">
                <div className="dropdown-item" onClick={() => { alert('墨工坊 - AI 小说写作工作站\n版本: 0.1.0\n\n专为AI短剧创作设计的小说写作工具'); setActiveMenu(null); }}>ℹ️ 关于</div>
                <div className="dropdown-item" onClick={() => { window.electronAPI?.openExternal?.('https://github.com'); setActiveMenu(null); }}>📖 官方文档</div>
              </div>
            )}
          </div>
        </div>
        <div className="topbar-spacer" />
        <button className="topbar-btn-outline" onClick={() => setNewProjectOpen(true)}>📄 新建项目</button>
        <button className="topbar-btn" onClick={() => setSettingsOpen(true)}>⚙️ 设置</button>
      </div>

      <div className="main">
        <Sidebar projectPath={projectDir} projectName={projectName} onRefresh={() => {}} />
        <ChatArea
          activeChat={activeChat}
          messages={currentMessages}
          onSendMessage={handleSendMessage}
          providers={providers}
          agentSelections={agentSelections}
          onSelectionChange={updateAgentSelection}
        />
        <RightPanel activeChat={activeChat} onChatChange={setActiveChat} />
      </div>

      <div className="bottom-log">
        <div className="log-header">
          <span>📋 操作日志</span>
          <span className="clear-btn" onClick={() => setGroupMessages([])}>清空</span>
        </div>
        <div className="log-content">
          {currentMessages.slice(-15).map((msg: any) => (
            <div key={msg.id} className="log-entry">
              <span className="log-time">{new Date(msg.timestamp).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}</span>
              <span className="log-text">
                {msg.sender === 'user' ? '👤用户' : msg.sender === 'orchestrator' ? '🎯调度' : msg.sender === 'writer' ? '✍️写作' : msg.sender === 'qc' ? '🔍质检' : '⚙️系统'}: {msg.content?.substring(0, 80)}
              </span>
            </div>
          ))}
        </div>
      </div>

      <SettingsModal isOpen={settingsOpen} onClose={() => setSettingsOpen(false)} onSave={handleSaveSettings} currentSettings={settings} />
      <NewProjectModal isOpen={newProjectOpen} onClose={() => setNewProjectOpen(false)} onSubmit={handleNewProject} />
    </div>
  );
}

export default App;