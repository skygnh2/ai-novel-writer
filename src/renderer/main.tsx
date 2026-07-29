import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import ErrorBoundary from './components/ErrorBoundary';
import './index.css';

// 全局错误捕获 - 防止白屏
window.addEventListener('error', (e) => {
  console.error('[GLOBAL ERROR]', e.message, e.filename, e.lineno, e.colno, e.error);
  document.body.innerHTML = `<div style="padding:20px;background:#1a1a2e;color:#e85b6b;font-family:monospace;font-size:13">
    <h2>⚠️ 全局错误</h2>
    <pre style="white-space:pre-wrap;word-break:break-all">${e.message}\n${e.filename}:${e.lineno}:${e.colno}\n${e.error?.stack || ''}</pre>
  </div>`;
});
window.addEventListener('unhandledrejection', (e) => {
  console.error('[UNHANDLED REJECTION]', e.reason);
  document.body.innerHTML = `<div style="padding:20px;background:#1a1a2e;color:#e85b6b;font-family:monospace;font-size:13">
    <h2>⚠️ 未处理的 Promise 拒绝</h2>
    <pre style="white-space:pre-wrap;word-break:break-all">${e.reason}</pre>
  </div>`;
});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);