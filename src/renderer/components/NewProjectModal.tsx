import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import './SettingsModal.css';

interface NewProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (name: string, workDir: string) => void;
}

const NewProjectModal: React.FC<NewProjectModalProps> = ({ isOpen, onClose, onSubmit }) => {
  const [name, setName] = useState('');
  const [workDir, setWorkDir] = useState('D:\\小说');

  if (!isOpen) return null;

  const handleSubmit = () => {
    if (!name.trim()) {
      alert('请输入项目名称');
      return;
    }
    onSubmit(name.trim(), workDir);
  };

  return createPortal(
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" style={{ width: 500 }} onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <span className="modal-title">📄 新建小说项目</span>
          <span className="modal-close" onClick={onClose}>×</span>
        </div>
        <div className="modal-body">
          <div className="form-group">
            <label className="form-label">小说名称</label>
            <input
              className="form-input"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="例如：砚心"
              autoFocus
            />
          </div>
          <div className="form-group">
            <label className="form-label">工作目录</label>
            <input
              className="form-input"
              value={workDir}
              onChange={e => setWorkDir(e.target.value)}
              placeholder="D:\小说"
            />
            <div style={{ fontSize: 11, color: '#8a8ba0', marginTop: 4 }}>
              项目将创建在：{workDir}\{name || '小说名'}\
            </div>
          </div>
        </div>
        <div className="modal-footer">
          <button className="topbar-btn-outline" onClick={onClose}>取消</button>
          <button className="topbar-btn" onClick={handleSubmit}>创建</button>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default NewProjectModal;