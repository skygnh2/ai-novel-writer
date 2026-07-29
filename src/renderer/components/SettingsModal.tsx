import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import './SettingsModal.css';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (settings: any) => void;
  currentSettings: any;
}

type TabType = 'models' | 'proxy' | 'imageGen' | 'general';

const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose, onSave, currentSettings }) => {
  const [activeTab, setActiveTab] = useState<TabType>('models');

  // Each time modal opens, create a deep copy of settings for local editing
  const [localProviders, setLocalProviders] = useState<any[]>([]);
  const [localHeartbeat, setLocalHeartbeat] = useState({ enabled: true, intervalMinutes: 30 });
  const [localCodeExec, setLocalCodeExec] = useState(false);
  const [localWorkDir, setLocalWorkDir] = useState('D:\\小说');

  // When modal opens, load from currentSettings
  useEffect(() => {
    if (isOpen) {
      console.log('[SettingsModal] Opening, loading currentSettings:', currentSettings);
      setLocalProviders(JSON.parse(JSON.stringify(currentSettings?.providers || [])));
      setLocalHeartbeat(currentSettings?.heartbeat || { enabled: true, intervalMinutes: 30 });
      setLocalCodeExec(currentSettings?.codeExecutionEnabled || false);
      setLocalWorkDir(currentSettings?.defaultWorkDir || 'D:\\小说');
    }
  }, [isOpen]); // Only re-sync when isOpen changes

  if (!isOpen) return null;

  const handleSave = () => {
    const result = {
      defaultWorkDir: localWorkDir,
      providers: localProviders,
      proxyLines: currentSettings?.proxyLines || [],
      heartbeat: localHeartbeat,
      codeExecutionEnabled: localCodeExec,
      agentModels: currentSettings?.agentModels || {},
    };
    console.log('[SettingsModal] Saving result:', result);
    onSave(result);
  };

  return createPortal(
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <span className="modal-title">⚙️ 设置</span>
          <span className="modal-close" onClick={onClose}>×</span>
        </div>
        <div className="modal-tabs">
          {([
            ['models', '模型管理'],
            ['proxy', '网络代理'],
            ['imageGen', '文生图配置'],
            ['general', '通用'],
          ] as [TabType, string][]).map(([key, label]) => (
            <div key={key} className={`modal-tab ${activeTab === key ? 'active' : ''}`} onClick={() => setActiveTab(key)}>
              {label}
            </div>
          ))}
        </div>
        <div className="modal-body">
          {activeTab === 'models' && <ModelsTab providers={localProviders} setProviders={setLocalProviders} />}
          {activeTab === 'proxy' && <ProxyTab />}
          {activeTab === 'imageGen' && <ImageGenTab />}
          {activeTab === 'general' && (
            <GeneralTab
              heartbeat={localHeartbeat} setHeartbeat={setLocalHeartbeat}
              codeExec={localCodeExec} setCodeExec={setLocalCodeExec}
              workDir={localWorkDir} setWorkDir={setLocalWorkDir}
            />
          )}
        </div>
        <div className="modal-footer">
          <button className="topbar-btn-outline" onClick={onClose}>取消</button>
          <button className="topbar-btn" onClick={handleSave}>保存</button>
        </div>
      </div>
    </div>,
    document.body
  );
};

// ── Models Tab ──
const ModelsTab: React.FC<{ providers: any[]; setProviders: (p: any[]) => void }> = ({ providers, setProviders }) => {
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [newKey, setNewKey] = useState('');
  const [fetching, setFetching] = useState<string | null>(null);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const handleConfirmAdd = () => {
    if (!newName.trim()) return;
    setProviders([...providers, {
      id: Date.now().toString(), name: newName.trim(),
      baseUrl: newUrl.trim(), apiKey: newKey.trim(), enabled: true, models: []
    }]);
    setNewName(''); setNewUrl(''); setNewKey('');
    setAdding(false);
  };

  const handleRemove = (id: string) => setProviders(providers.filter(p => p.id !== id));

  const handleUpdateField = (id: string, field: string, value: string) => {
    setProviders(providers.map(p => p.id === id ? { ...p, [field]: value } : p));
  };

  const fetchModels = async (provider: any) => {
    setFetching(provider.id);
    try {
      const result = await window.electronAPI.listModels({ baseUrl: provider.baseUrl, apiKey: provider.apiKey });
      const newModels = result.map((m: any) => ({ id: m.id, name: m.name || m.id, contextSize: 4096, enabled: true }));
      setProviders(providers.map(p => p.id === provider.id ? { ...p, models: newModels } : p));
    } catch (err: any) {
      alert('拉取模型列表失败: ' + (err.message || '未知错误'));
    }
    setFetching(null);
  };

  const toggleModel = (providerId: string, modelId: string) => {
    setProviders(providers.map(p => p.id !== providerId ? p : { ...p, models: p.models.map((m: any) => m.id === modelId ? { ...m, enabled: !m.enabled } : m) }));
  };

  const updateContextSize = (providerId: string, modelId: string, size: number) => {
    setProviders(providers.map(p => p.id !== providerId ? p : { ...p, models: p.models.map((m: any) => m.id === modelId ? { ...m, contextSize: size } : m) }));
  };

  const toggleExpand = (id: string) => setExpandedIds(prev => ({ ...prev, [id]: !prev[id] }));

  return (
    <div>
      <div className="provider-header-text">配置模型提供商，各Agent在聊天界面自由选择使用哪个提供商的模型</div>
      <div className="preset-row">
        <button className="preset-btn" onClick={() => { if (adding) { handleConfirmAdd(); } else { setAdding(true); } }}>
          {adding ? '✅ 确认添加' : '＋ 添加提供商'}
        </button>
        {adding && <button className="preset-btn" onClick={() => { setAdding(false); setNewName(''); setNewUrl(''); setNewKey(''); }}>取消</button>}
      </div>

      {adding && (
        <div className="provider-block" style={{ borderColor: 'var(--accent)' }}>
          <div className="form-group"><label className="form-label">提供商名称 *</label><input className="form-input" value={newName} onChange={e => setNewName(e.target.value)} placeholder="例如: Qwen" autoFocus /></div>
          <div className="form-group"><label className="form-label">API Base URL</label><input className="form-input" value={newUrl} onChange={e => setNewUrl(e.target.value)} placeholder="https://api.example.com/v1" /></div>
          <div className="form-group"><label className="form-label">API Key</label><input className="form-input" type="password" value={newKey} onChange={e => setNewKey(e.target.value)} placeholder="填写API Key" /></div>
        </div>
      )}

      {providers.length === 0 && !adding && <div className="settings-empty-hint">暂无提供商，点击「添加提供商」开始配置</div>}

      {providers.map((p) => (
        <div key={p.id} className="provider-block">
          <div className="provider-header" onClick={() => toggleExpand(p.id)}>
            <span className="provider-expand">{expandedIds[p.id] ? '▼' : '▶'}</span>
            <span className="provider-status on" />
            <span className="provider-name">{p.name}</span>
            <span className="provider-models-count">{p.models?.filter((m: any) => m.enabled).length || 0}/{p.models?.length || 0} 已启用</span>
            <button className="preset-btn" style={{ marginLeft: 8, padding: '4px 8px', fontSize: 11 }} onClick={(e) => { e.stopPropagation(); handleRemove(p.id); }}>删除</button>
          </div>
          {expandedIds[p.id] && (
            <div className="provider-body">
              <div className="form-row">
                <div className="form-group"><label className="form-label">API Base URL</label><input className="form-input" value={p.baseUrl} onChange={e => handleUpdateField(p.id, 'baseUrl', e.target.value)} /></div>
                <div className="form-group"><label className="form-label">API Key</label><input className="form-input" type="password" value={p.apiKey} onChange={e => handleUpdateField(p.id, 'apiKey', e.target.value)} /></div>
              </div>
              <div style={{ marginTop: 10 }}>
                <button className="preset-btn" onClick={() => fetchModels(p)} disabled={fetching === p.id}>
                  {fetching === p.id ? '⏳ 拉取中...' : '🔄 拉取可用模型列表'}
                </button>
                {p.models?.length > 0 && <span style={{ fontSize: 11, color: 'var(--green)', marginLeft: 8 }}>✅ 已拉取 {p.models.length} 个模型</span>}
              </div>
              {p.models?.length > 0 && (
                <div>
                  <div style={{ fontSize: 11, color: 'var(--text-dim)', marginTop: 10, marginBottom: 6 }}>可用模型（勾选启用的模型将出现在Agent的模型选择下拉框中）</div>
                  <div className="model-checkbox-list">
                    {p.models.map((m: any) => (
                      <div key={m.id} className="model-checkbox-item">
                        <input type="checkbox" checked={m.enabled} onChange={() => toggleModel(p.id, m.id)} />
                        <span className="model-name">{m.id}</span>
                        <span className="model-desc" style={{ marginRight: 8 }}>上下文:</span>
                        <input className="model-context-input" type="number" value={m.contextSize}
                          onChange={(e) => updateContextSize(p.id, m.id, parseInt(e.target.value) || 4096)}
                          onClick={(e) => e.stopPropagation()} style={{ width: 90 }} />
                        <span className="model-desc">tokens</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {p.models?.length === 0 && fetching !== p.id && (
                <div style={{ fontSize: 12, color: 'var(--text-dim)', padding: '8px 0' }}>点击「拉取可用模型列表」从 {p.name} API 获取模型</div>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

const ProxyTab: React.FC = () => (
  <div>
    <div className="provider-header-text">管理代理线路，代理选择在Agent聊天界面直接操作</div>
    <div className="preset-row">
      <button className="preset-btn" onClick={() => alert('导入Clash订阅功能开发中...')}>📥 导入Clash订阅</button>
      <button className="preset-btn" onClick={() => alert('添加单条代理功能开发中...')}>＋ 添加单条代理</button>
    </div>
    <div className="settings-empty-hint">暂无线路，请导入Clash订阅或添加单条代理</div>
  </div>
);

const ImageGenTab: React.FC = () => (
  <div className="provider-block">
    <div className="provider-header">
      <span className="provider-expand">▼</span>
      <span className="provider-name">🎨 文生图模型</span>
    </div>
    <div className="provider-body">
      <div className="form-group"><label className="form-label">服务类型</label>
        <select className="form-input"><option>DALL-E</option><option>Stable Diffusion</option><option>ComfyUI</option><option>自定义API</option></select>
      </div>
      <div className="form-group"><label className="form-label">API地址</label><input className="form-input" placeholder="http://localhost:8188/api" /></div>
      <div className="form-group"><label className="form-label">API Key</label><input className="form-input" type="password" placeholder="填写API Key" /></div>
      <div className="form-row">
        <div className="form-group"><label className="form-label">默认宽度</label><input className="form-input" defaultValue="1024" /></div>
        <div className="form-group"><label className="form-label">默认高度</label><input className="form-input" defaultValue="1536" /></div>
      </div>
    </div>
  </div>
);

const GeneralTab: React.FC<{
  heartbeat: any; setHeartbeat: (h: any) => void;
  codeExec: boolean; setCodeExec: (v: boolean) => void;
  workDir: string; setWorkDir: (v: string) => void;
}> = ({ heartbeat, setHeartbeat, codeExec, setCodeExec, workDir, setWorkDir }) => (
  <div className="provider-block">
    <div className="provider-header">
      <span className="provider-expand">▼</span>
      <span className="provider-name">⚙️ 通用设置</span>
    </div>
    <div className="provider-body">
      <div className="form-group">
        <label className="form-label">默认工作目录</label>
        <input className="form-input" value={workDir} onChange={e => setWorkDir(e.target.value)} />
      </div>
      <div className="switch-row">
        <span className="form-label">定时心跳</span>
        <div className={`switch ${heartbeat.enabled ? 'on' : ''}`} onClick={() => setHeartbeat({ ...heartbeat, enabled: !heartbeat.enabled })} />
      </div>
      <div className="form-group">
        <label className="form-label">心跳间隔（分钟）</label>
        <input className="form-input" type="number" value={heartbeat.intervalMinutes} onChange={e => setHeartbeat({ ...heartbeat, intervalMinutes: parseInt(e.target.value) || 30 })} />
      </div>
      <div className="switch-row">
        <span className="form-label">代码执行权限</span>
        <div className={`switch ${codeExec ? 'on' : ''}`} onClick={() => setCodeExec(!codeExec)} />
      </div>
      <div className="form-row">
        <div className="form-group"><label className="form-label">主题</label><select className="form-input"><option>深色</option><option>浅色</option></select></div>
        <div className="form-group"><label className="form-label">语言</label><select className="form-input"><option>中文</option><option>English</option></select></div>
      </div>
    </div>
  </div>
);

export default SettingsModal;