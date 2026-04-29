# Content Foundry（内容引擎）

一个本地优先、可直接运行的内容生产 Agent 演示项目。`Content Foundry（内容引擎）` 把内容工作流拆成四个阶段：

- `Strategist Agent`：分析受众痛点、平台特性和传播角度
- `Writer Agent`：生成标题、导语、正文和视觉建议
- `Repurpose Agent`：把长文拆成短贴文、口播和话题标签
- `Critic Agent`：做发布前评分、风险提示和下一步建议

默认使用本地生成引擎，因此不联网也能跑通完整演示。若你有兼容 OpenAI Chat Completions 的模型服务，也可以通过环境变量切换到真实模型。

## 运行方式

### 1. 启动

```powershell
node src/server.js
```

默认地址：

```text
http://localhost:3000
```

### 2. 开发模式

```powershell
npm run dev
```

### 3. 运行测试

```powershell
npm test
```

## 环境变量

复制 `.env.example` 后按需配置：

```text
PORT=3000
LLM_PROVIDER=mock
LLM_MODEL=gpt-4.1-mini
LLM_BASE_URL=https://api.openai.com/v1
LLM_API_KEY=your_api_key_here
```

说明：

- `LLM_PROVIDER=mock`：使用内置本地生成逻辑
- `LLM_PROVIDER=openai-compatible`：调用兼容 `POST /chat/completions` 的模型服务

## 接口

### `POST /api/generate`

请求体示例：

```json
{
  "productName": "Content Foundry",
  "audience": "中小团队市场负责人",
  "platform": "公众号",
  "tone": "专业、克制、有方法感",
  "goal": "提升品牌认知并沉淀销售线索",
  "differentiators": "比单点 AI 文案工具更完整，覆盖策略、长文、分发和复盘全流程",
  "references": "已有十余次内部试运行，内容准备时间平均缩短约 60%",
  "constraints": "避免绝对化承诺，保持商业表达真实可信"
}
```

返回内容包括：

- `strategy`：定位、痛点、内容支柱、钩子、研究清单
- `article`：标题、导语、提纲、正文、关键词、视觉建议
- `distribution`：多渠道短文案、口播脚本、hashtags、发布检查项
- `quality`：评分、优势、风险和下一步建议
- `trace`：多 Agent 执行轨迹

## 项目结构

```text
.
├─ public/
│  ├─ app.js
│  ├─ index.html
│  └─ styles.css
├─ src/
│  ├─ content-agent.js
│  ├─ llm-client.js
│  └─ server.js
├─ test/
│  └─ content-agent.test.js
├─ .env.example
├─ .gitignore
├─ package.json
└─ README.md
```

## 演示建议

用于申请或展示时，可以把这个项目描述为：

> 我构建了一个名为 Content Foundry（内容引擎）的 AI 内容生产 Agent。系统会根据产品、受众、平台和目标，自动完成选题定位、长文生成、渠道拆分和发布前评估，形成一条标准化内容生产链。该工作流包含多阶段推理与多 Agent 协作，可以显著缩短内容准备时间，并提升内容表达的一致性和复用效率。
