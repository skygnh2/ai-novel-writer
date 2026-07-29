# 📖 墨工坊 — AI 小说写作工作站

> 专为 **AI 短剧创作** 设计的小说写作工具，基于多 Agent 协作架构，实现自动化小说创作工作流。

---

## ✨ 功能特色

### 🤖 三 Agent 协作架构
- **🎯 调度 Agent（Orchestrator）**：接收用户需求，拆解为子任务，控制工作流程，管理章节序列化和质检循环
- **✍️ 写作 Agent（Writer）**：基于大纲、卷纲、细纲和前文内容创作小说章节，严格遵循大纲内容
- **🔍 质检 Agent（QC）**：全篇阅读检查，使用 5 维评分系统（字数/AI味/逻辑连贯/重复度/模板，满分10，通过阈值≥9.2）

### 💬 智能群聊系统
- **创作群聊**：所有 Agent 共同参与讨论，使用 @ 提及指定 Agent 回复
- **Agent 独立会话**：与单个 Agent 进行一对一对话，支持独立配置模型和代理

### ⚙️ 灵活的模型配置
- 支持多个 LLM 提供商（兼容 OpenAI API 格式）
- 每个 Agent 可独立配置不同的模型
- 内置代理选择（直连/日本/美国/香港/新加坡节点）
- 设置自动持久化保存

### 📂 项目管理
- 完整的项目目录结构（大纲、卷纲、细纲、章节、质检报告等）
- 文件树侧边栏浏览
- 操作日志实时记录

---

## 🚀 快速开始

### 环境要求
- **Node.js** ≥ 18
- **npm** ≥ 9

### 安装与运行

```bash
# 克隆仓库
git clone https://github.com/your-username/ai-novel-writer.git
cd ai-novel-writer

# 安装依赖
npm install

# 开发模式运行（需要同时启动两个终端）
npm run dev

# 或者只构建
npm run build

# 构建后运行
npx electron .
```

### 打包为 exe

```bash
npm run package
```

打包后的 exe 文件位于 `release/` 目录下。

---

## 📁 项目结构

```
ai-novel-writer/
├── src/
│   ├── main/                # Electron 主进程
│   │   ├── index.ts         # 主窗口、IPC 通信、Agent 调用
│   │   └── preload.ts       # 预加载脚本，暴露 API
│   ├── renderer/            # React 渲染进程
│   │   ├── App.tsx          # 主应用组件
│   │   ├── App.css          # 全局样式
│   │   ├── main.tsx         # React 入口
│   │   └── components/      # UI 组件
│   │       ├── Sidebar.tsx      # 项目文件树
│   │       ├── ChatArea.tsx     # 聊天界面
│   │       ├── RightPanel.tsx   # Agent 列表面板
│   │       ├── SettingsModal.tsx # 设置弹窗
│   │       ├── NewProjectModal.tsx # 新建项目弹窗
│   │       └── ErrorBoundary.tsx   # 错误边界
│   └── shared/              # 共享类型定义
├── package.json
├── tsconfig.main.json       # 主进程 TypeScript 配置
├── vite.config.ts           # Vite 构建配置
└── README.md
```

---

## 🔧 技术栈

| 层级 | 技术 |
|------|------|
| 桌面框架 | Electron 33 |
| UI 框架 | React 18 + TypeScript |
| 构建工具 | Vite 6 |
| LLM 接口 | OpenAI 兼容 API（fetch） |
| 打包工具 | electron-builder |

---

## 📋 工作流程

```
用户输入需求
    ↓
🎯 调度 Agent 分析 & 拆解任务
    ↓
✍️ 写作 Agent 创作章节
    ↓
🔍 质检 Agent 评分检查
    ↓  (分数 < 9.2)
✍️ 写作 Agent 修改重写
    ↓  (分数 ≥ 9.2)
✅ 通过，进入下一章
```

---

## 📝 质检评分维度

| 维度 | 说明 | 权重 |
|------|------|------|
| 字数达标 | 章节字数是否符合要求 | 20% |
| AI 味检测 | 是否有明显的 AI 生成痕迹 | 20% |
| 逻辑连贯 | 与前文和大纲的逻辑一致性 | 25% |
| 重复度 | 内容是否冗余重复 | 15% |
| 模板检查 | 是否套用固定模板 | 20% |

**满分：10 分 | 通过阈值：≥ 9.2 分**

---

## ⚠️ 注意事项

- 本项目仍处于早期开发阶段
- Agent 间通信采用前台同步模式，长文本生成可能需要等待
- 建议为不同 Agent 配置合适的模型以获得最佳效果
- 所有设置和 Agent 模型选择会自动保存

---

## 📄 许可证

MIT License

---

> 🛠️ 由 **墨工坊** 团队打造，助力 AI 创意写作
