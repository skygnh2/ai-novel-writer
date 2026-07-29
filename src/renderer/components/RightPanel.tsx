import React, { useState } from 'react';
import './RightPanel.css';

interface RightPanelProps {
  activeChat: string;
  onChatChange: (chat: string) => void;
}

const RightPanel: React.FC<RightPanelProps> = ({ activeChat, onChatChange }) => {
  const [expandedAgents, setExpandedAgents] = useState<Record<string, boolean>>({});

  const agents = [
    { id: 'orchestrator', name: '调度Agent', icon: '🎯', model: 'qwen-max', status: 'online' },
    { id: 'writer', name: '写作Agent', icon: '✍️', model: 'claude-sonnet-4', status: 'online' },
    { id: 'qc', name: '质检Agent', icon: '🔍', model: 'minimax-m2.7', status: 'busy' },
  ];

  const toggleExpand = (e: React.MouseEvent, agentId: string) => {
    e.stopPropagation();
    setExpandedAgents(prev => ({ ...prev, [agentId]: !prev[agentId] }));
  };

  const handleAgentClick = (agentId: string) => {
    // 直接切换到该Agent的独立会话
    onChatChange(agentId);
  };

  return (
    <div className="right-panel">
      <div className="conv-section-label">对话</div>

      {/* 群聊置顶 */}
      <div
        className={`conv-group-chat ${activeChat === 'group' ? 'active' : ''}`}
        onClick={() => onChatChange('group')}
      >
        <div className="conv-group-chat-header">
          <span className="icon">💬</span>
          <span className="name">创作群聊</span>
        </div>
        <div className="conv-group-chat-meta">点击进入群聊</div>
      </div>

      {/* Agent 列表 */}
      <div className="conv-tree">
        {agents.map(agent => (
          <div key={agent.id} className="agent-node">
            <div
              className={`agent-node-header ${activeChat === agent.id ? 'active-session' : ''}`}
              onClick={() => handleAgentClick(agent.id)}
            >
              <span className={`agent-dot ${agent.status}`} />
              <span className="agent-icon">{agent.icon}</span>
              <span className="agent-name">{agent.name}</span>
            </div>
          </div>
        ))}
      </div>

      {/* 底部控制区 */}
      <div className="ctrl-section">
        <div className="heartbeat-info">
          <span className="heartbeat-label">⏰ 心跳</span>
          <span className="heartbeat-value">30min · 开</span>
        </div>
        <div className="ctrl-buttons">
          <button className="ctrl-btn">⏸ 暂停</button>
          <button className="ctrl-btn danger">⏹ 终止</button>
        </div>
      </div>
    </div>
  );
};

export default RightPanel;