// Type declarations for window.electronAPI
// Must match the preload.ts API surface

interface ElectronAPI {
  // File operations
  readFile: (filePath: string) => Promise<string>;
  writeFile: (filePath: string, content: string) => Promise<void>;
  editFile: (filePath: string, oldText: string, newText: string) => Promise<void>;
  listDir: (dirPath: string) => Promise<Array<{ name: string; isDir: boolean }>>;
  fileExists: (filePath: string) => Promise<boolean>;
  countChars: (filePath: string) => Promise<{ total: number; cjk: number }>;

  // Agent communication
  agentChat: (params: {
    agentId: string;
    text: string;
    sessionId?: string;
    projectPath?: string;
  }) => Promise<{
    id: string;
    sender: string;
    content: string;
    timestamp: number;
    sessionId?: string;
    mentions?: string[];
    metadata?: Record<string, unknown>;
  }>;
  agentSendGroup: (
    text: string,
    mentions?: string[],
  ) => Promise<{
    id: string;
    sender: string;
    content: string;
    timestamp: number;
    mentions?: string[];
  }>;

  // LLM API calls
  callLLM: (params: {
    providerId: string;
    modelId: string;
    messages: Array<{ role: string; content: string }>;
    temperature?: number;
    maxTokens?: number;
    proxyLineId?: string | null;
  }) => Promise<{
    content: string;
    usage?: {
      promptTokens: number;
      completionTokens: number;
      totalTokens: number;
    };
  }>;
  listModels: (provider: {
    id: string;
    name: string;
    baseUrl: string;
    apiKey: string;
    enabled: boolean;
    models: Array<{ id: string; name: string; contextSize: number; enabled: boolean }>;
  }) => Promise<Array<{ id: string; name: string; contextSize: number; enabled: boolean }>>;

  // Proxy
  testProxy: (proxyLine: {
    id: string;
    name: string;
    protocol: string;
    host: string;
    port: number;
    username?: string;
    password?: string;
    rawUri?: string;
    latency: number | null;
    enabled: boolean;
  }) => Promise<number>;

  // Project management
  createProject: (name: string, workDir: string) => Promise<{
    name: string;
    path: string;
    createdAt: number;
    agents: unknown[];
    heartbeat: unknown;
  }>;
  loadProject: (projectPath: string) => Promise<{
    name: string;
    path: string;
    createdAt: number;
    agents: unknown[];
    heartbeat: unknown;
  } | null>;
  saveProject: (config: {
    name: string;
    path: string;
    createdAt: number;
    agents: unknown[];
    heartbeat: unknown;
  }) => Promise<void>;

  // Settings
  getSettings: () => Promise<Record<string, unknown>>;
  setSettings: (settings: Record<string, unknown>) => Promise<Record<string, unknown>>;

  // Heartbeat
  heartbeatStart: (intervalMinutes: number) => Promise<void>;
  heartbeatStop: () => Promise<void>;
  heartbeatStatus: () => Promise<{
    running: boolean;
    intervalMinutes: number;
    lastBeat: number | null;
  }>;

  // Chat persistence
  chatSave: (history: Record<string, unknown>) => Promise<void>;
  chatLoad: (sessionId: string) => Promise<Record<string, unknown> | null>;
  chatList: () => Promise<Array<Record<string, unknown>>>;

  // Log
  logAppend: (entry: {
    level: string;
    source: string;
    message: string;
  }) => Promise<{ id: string; timestamp: number; level: string; source: string; message: string }>;
  logList: (limit?: number) => Promise<Array<Record<string, unknown>>>;
  logClear: () => Promise<void>;

  // Dialog
  dialogOpenDir: () => Promise<string | null>;
  dialogSaveFile: (defaultName?: string) => Promise<string | null>;
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}

export {};
