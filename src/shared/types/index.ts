// ============================================================
// InkForge / 墨工坊 — Shared Type Definitions
// ============================================================

export type AgentId = 'orchestrator' | 'writer' | 'qc';

export const AGENT_META: Record<AgentId, { name: string; icon: string; color: string }> = {
  orchestrator: { name: '调度Agent', icon: '🎯', color: '#f0a040' },
  writer: { name: '写作Agent', icon: '✍️', color: '#5db4e8' },
  qc: { name: '质检Agent', icon: '🔍', color: '#e85b6b' },
};

export interface ChatMessage {
  id: string;
  sender: AgentId | 'user' | 'system';
  content: string;
  timestamp: number;
  mentions?: AgentId[];
  filePaths?: string[];
}

export interface ModelProvider {
  id: string;
  name: string;
  baseUrl: string;
  apiKey: string;
  enabled: boolean;
  models: ModelConfig[];
}

export interface ModelConfig {
  id: string;
  name: string;
  contextSize: number;
  enabled: boolean;
}

export interface ProxyLine {
  id: string;
  name: string;
  protocol: string;
  host: string;
  port: number;
  latency: number | null;
  enabled: boolean;
}

export function genId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

export function cjkCount(text: string): number {
  let count = 0;
  for (const ch of text) {
    const code = ch.codePointAt(0)!;
    if ((code >= 0x4e00 && code <= 0x9fff) || (code >= 0x3400 && code <= 0x4dbf)) count++;
  }
  return count;
}