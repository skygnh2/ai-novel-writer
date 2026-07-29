import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props { children: ReactNode; }
interface State { hasError: boolean; error: Error | null; errorInfo: ErrorInfo | null; }

class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    this.setState({ errorInfo });
    console.error('[ErrorBoundary]', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: 20, background: '#1a1a2e', color: '#e85b6b', fontFamily: 'monospace', fontSize: 13, height: '100vh', overflow: 'auto' }}>
          <h2 style={{ color: '#f0a040' }}>⚠️ 渲染错误</h2>
          <pre style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-all', color: '#e85b6b' }}>
            {this.state.error?.message}
          </pre>
          <pre style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-all', color: '#8a8ba0', fontSize: 11, marginTop: 10 }}>
            {this.state.errorInfo?.componentStack}
          </pre>
          <button onClick={() => this.setState({ hasError: false, error: null, errorInfo: null })} style={{ marginTop: 20, padding: '8px 16px', background: '#f0a040', color: '#1a1a2e', border: 'none', borderRadius: 4, cursor: 'pointer' }}>
            重试
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default ErrorBoundary;
