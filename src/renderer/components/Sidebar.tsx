import React, { useState, useEffect, useCallback } from 'react';

interface FileNode {
  name: string;
  fullPath: string;
  isDirectory: boolean;
  children?: FileNode[];
  expanded?: boolean;
}

interface SidebarProps {
  projectPath: string | null;
  projectName: string | null;
  onRefresh: () => void;
}

const getFileIcon = (name: string, isDir: boolean): string => {
  if (isDir) return '📂';
  const ext = name.split('.').pop()?.toLowerCase() || '';
  switch (ext) {
    case 'md': case 'txt': case 'markdown': return '📝';
    case 'json': return '📋';
    case 'yaml': case 'yml': return '⚙️';
    case 'png': case 'jpg': case 'jpeg': case 'gif': case 'webp': return '🖼️';
    case 'js': case 'ts': case 'tsx': case 'jsx': return '💻';
    case 'css': return '🎨';
    case 'html': return '🌐';
    case 'lock': return '🔒';
    default: return '📄';
  }
};

const SKIP_DIRS = new Set(['node_modules', '.git', '.vscode', '.idea', 'dist', 'out']);

const Sidebar: React.FC<SidebarProps> = ({ projectPath, projectName }) => {
  const [tree, setTree] = useState<FileNode[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const buildTree = useCallback(async (dirPath: string): Promise<FileNode[]> => {
    try {
      const entries = await window.electronAPI.listDir(dirPath);
      if (!entries || !Array.isArray(entries)) return [];

      const nodes: FileNode[] = [];
      const sorted = [...entries].sort((a, b) => {
        if (a.isDir !== b.isDir) return a.isDir ? -1 : 1;
        return a.name.localeCompare(b.name);
      });

      for (const entry of sorted) {
        if (entry.name.startsWith('.')) continue;
        if (SKIP_DIRS.has(entry.name)) continue;

        const fullPath = dirPath.replace(/\\/g, '/') + '/' + entry.name;
        const node: FileNode = {
          name: entry.name,
          fullPath,
          isDirectory: entry.isDir,
        };

        if (entry.isDir) {
          node.children = await buildTree(fullPath);
          node.expanded = false;
        }

        nodes.push(node);
      }

      return nodes;
    } catch {
      return [];
    }
  }, []);

  const loadTree = useCallback(async () => {
    if (!projectPath) { setTree([]); return; }
    setLoading(true);
    setError(null);
    try {
      const nodes = await buildTree(projectPath);
      setTree(nodes);
    } catch (err) {
      setError(`加载失败: ${err}`);
    } finally {
      setLoading(false);
    }
  }, [projectPath, buildTree]);

  useEffect(() => {
    loadTree();
  }, [loadTree]);

  const toggleExpand = (fullPath: string) => {
    const toggle = (nodes: FileNode[]): FileNode[] =>
      nodes.map(n => {
        if (n.fullPath === fullPath) return { ...n, expanded: !n.expanded };
        if (n.children) return { ...n, children: toggle(n.children) };
        return n;
      });
    setTree(toggle(tree));
  };

  const renderNode = (node: FileNode, depth: number = 0): React.ReactNode => {
    const indent = depth * 16;
    const icon = getFileIcon(node.name, node.isDirectory);

    return (
      <React.Fragment key={node.fullPath}>
        <div
          className="file-item"
          style={{ paddingLeft: `${14 + indent}px` }}
          onClick={() => { if (node.isDirectory) toggleExpand(node.fullPath); }}
        >
          {node.isDirectory ? (
            <span className="tree-arrow">{node.expanded ? '▼' : '▶'}</span>
          ) : (
            <span className="tree-arrow placeholder" />
          )}
          <span className="icon">{icon}</span>
          <span className="file-name">{node.name}</span>
        </div>
        {node.isDirectory && node.expanded && node.children && (
          <div className="tree-children">
            {node.children.map(child => renderNode(child, depth + 1))}
          </div>
        )}
      </React.Fragment>
    );
  };

  return (
    <div className="sidebar">
      <div className="sidebar-header">
        <span>📁 项目文件</span>
        {projectName && <span className="project-name">{projectName}</span>}
      </div>

      <div className="file-tree">
        {!projectPath && (
          <div className="file-tree-empty">
            <div className="empty-icon">📂</div>
            <div className="empty-text">暂无项目</div>
            <div className="empty-hint">点击顶部「新建项目」开始</div>
          </div>
        )}

        {projectPath && loading && (
          <div className="file-tree-loading">
            <span className="spinner" />
            <span>加载中...</span>
          </div>
        )}

        {projectPath && error && (
          <div className="file-tree-error">
            <span>{error}</span>
            <button className="retry-btn" onClick={loadTree}>重试</button>
          </div>
        )}

        {projectPath && !loading && !error && tree.length === 0 && (
          <div className="file-tree-empty">
            <div className="empty-text">空项目</div>
          </div>
        )}

        {projectPath && !loading && !error && tree.map(node => renderNode(node))}
      </div>

      {projectPath && (
        <div className="sidebar-footer">
          <button className="sidebar-refresh-btn" onClick={loadTree}>🔄 刷新</button>
        </div>
      )}
    </div>
  );
};

export default Sidebar;
