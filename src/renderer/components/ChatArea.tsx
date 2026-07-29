import React, { useState, useRef, useEffect } from 'react';
import { ChatMessage } from '../App';
import './ChatArea.css';

interface ChatAreaProps {
  activeChat: string;
  messages: ChatMessage[];
  onSendMessage: (text: string) => void;
  providers: any[];
  agentSelections: Record<string, { model: string; proxy: string }>;
  onSelectionChange: (agentId: string, selection: { model: string; proxy: string }) => void;
}

const agentColors: Record<string, string> = {
  user: '#4dd0a0',
  orchestrator: '#f0a040',
  writer: '#5db4e8',
  qc: '#e85b6b',
  system: '#8a8ba0'
};

const agentIcons: Record<string, string> = {
  user: '👤',
  orchestrator: '🎯',
  writer: '✍️',
  qc: '🔍',
  system: '⚙️'
};

const agentNames: Record<string, string> = {
  user: '主人',
  orchestrator: '调度Agent',
  writer: '写作Agent',
  qc: '质检Agent',
  system: '系统'
};

const PROXY_OPTIONS = [
  { id: 'direct', name: '⚡ 直连（不使用代理）' },
  { id: 'japan-01', name: '🟢 日本节点01 (ss)' },
  { id: 'us-02', name: '🟢 美国节点02 (vmess)' },
  { id: 'hk-03', name: '🟢 香港节点03 (trojan)' },
  { id: 'sg-04', name: '🟢 新加坡04 (vless)' },
];

const ChatArea: React.FC<ChatAreaProps> = ({ activeChat, messages, onSendMessage, providers, agentSelections, onSelectionChange }) => {
  const [input, setInput] = useState('');
  const [showAtDropdown, setShowAtDropdown] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // 从 agentSelections 获取当前Agent的选择
  const currentSelection = agentSelections[activeChat] || { model: '', proxy: 'direct' };
  const selectedModel = currentSelection.model;
  const selectedProxy = currentSelection.proxy;

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // 从 providers 构建模型列表
  const modelOptions = providers.flatMap((p: any) =>
    (p.models || []).filter((m: any) => m.enabled).map((m: any) => ({
      id: `${p.id}:${m.id}`,
      name: `${p.name} · ${m.id}`,
      providerName: p.name,
      providerId: p.id,
      modelId: m.id,
      contextSize: m.contextSize,
    }))
  );

  // 当切换Agent且该Agent没有选择过模型时，设置默认模型
  useEffect(() => {
    if (activeChat !== 'group' && !selectedModel && modelOptions.length > 0) {
      onSelectionChange(activeChat, { model: modelOptions[0].id, proxy: 'direct' });
    }
  }, [activeChat, selectedModel, modelOptions.length]);

  const handleSend = () => {
    const text = input.trim();
    if (!text) return;
    onSendMessage(text);
    setInput('');
    setShowAtDropdown(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setInput(val);
    const cursorPos = e.target.selectionStart;
    const textBefore = val.substring(0, cursorPos);
    const lastAt = textBefore.lastIndexOf('@');
    if (lastAt >= 0 && (lastAt === 0 || textBefore[lastAt - 1] === ' ' || textBefore[lastAt - 1] === '\n')) {
      setShowAtDropdown(true);
    } else {
      setShowAtDropdown(false);
    }
  };

  const insertAt = (name: string) => {
    const cursorPos = inputRef.current?.selectionStart || input.length;
    const textBefore = input.substring(0, cursorPos);
    const lastAt = textBefore.lastIndexOf('@');
    if (lastAt >= 0) {
      const newText = input.substring(0, lastAt) + '@' + name + ' ' + input.substring(cursorPos);
      setInput(newText);
    }
    setShowAtDropdown(false);
    inputRef.current?.focus();
  };

  const formatContent = (content: any) => {
    const safe = content || '(无响应)';
    return safe
      .replace(/@(\S+)/g, '<span class="at-mention">@$1</span>')
      .replace(/\n/g, '<br/>');
  };

  const isAgentChat = activeChat !== 'group';
  const agentLabel = isAgentChat ? (agentNames[activeChat] || activeChat) : null;

  return (
    <div className="chat-area">
      <div className="chat-header">
        <div className="chat-title">
          {isAgentChat ? agentIcons[activeChat] : '💬'} {isAgentChat ? `${agentLabel} — 独立会话` : '创作群聊'}
        </div>
        <div className="chat-meta">
          {/* Agent独立会话时显示模型和代理选择 */}
          {isAgentChat && (
            <>
              <div className="model-selector">
                <span className="label">模型</span>
                <select className="agent-model-select" value={selectedModel} onChange={e => onSelectionChange(activeChat, { model: e.target.value, proxy: selectedProxy })}>
                  {modelOptions.length === 0 ? (
                    <option value="">暂无可用模型</option>
                  ) : (
                    modelOptions.map(m => (
                      <option key={m.id} value={m.id}>{m.name}</option>
                    ))
                  )}
                </select>
              </div>
              <div className="model-selector">
                <span className="label">代理</span>
                <select className="agent-model-select" value={selectedProxy} onChange={e => onSelectionChange(activeChat, { model: selectedModel, proxy: e.target.value })}>
                  {PROXY_OPTIONS.map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>
            </>
          )}
          <span className="round-badge">{messages.length} 条消息</span>
        </div>
      </div>

      <div className="chat-messages">
        {messages.map(msg => (
          <div key={msg.id} className={`msg msg-${msg.sender}`}>
            <div className="msg-avatar">{msg.status === 'sending' ? '⏳' : agentIcons[msg.sender]}</div>
            <div className="msg-body">
              <div className="msg-header">
                <span className="msg-name" style={{ color: agentColors[msg.sender] }}>
                  {agentNames[msg.sender]}
                </span>
                <span className="msg-time">
                  {new Date(msg.timestamp).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}
                </span>
                {msg.status === 'sending' && <span style={{ color: 'var(--yellow)', fontSize: 11 }}>发送中...</span>}
              </div>
              <div
                className="msg-content"
                dangerouslySetInnerHTML={{ __html: formatContent(msg.content) }}
              />
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      <div className="chat-input-area">
        <div className="chat-input-row" style={{ position: 'relative' }}>
          {showAtDropdown && (
            <div className="at-dropdown" style={{ display: 'block' }}>
              <div className="at-dropdown-item" onClick={() => insertAt('调度Agent')}>
                <span className="item-icon">🎯</span>
                <span className="item-name">调度Agent</span>
              </div>
              <div className="at-dropdown-item" onClick={() => insertAt('写作Agent')}>
                <span className="item-icon">✍️</span>
                <span className="item-name">写作Agent</span>
              </div>
              <div className="at-dropdown-item" onClick={() => insertAt('质检Agent')}>
                <span className="item-icon">🔍</span>
                <span className="item-name">质检Agent</span>
              </div>
            </div>
          )}
          <textarea
            ref={inputRef}
            className="chat-input"
            value={input}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            placeholder={isAgentChat ? `向${agentLabel}发送消息...` : '输入消息，输入 @ 可指定Agent...'}
            rows={1}
          />
          <button className="chat-send-btn" onClick={handleSend}>发送</button>
        </div>
        <div className="chat-input-hint">
          {isAgentChat
            ? `💡 在此与${agentLabel}直接对话，可使用左侧模型和代理选择配置`
            : '💡 输入 @ 选择Agent，被@到的Agent会读取你的消息并响应'
          }
        </div>
      </div>
    </div>
  );
};

export default ChatArea;