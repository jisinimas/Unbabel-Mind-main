# 开源项目与 AI 工具使用说明

## 1. 开源技术栈

本项目使用的主要开源技术如下：

| 名称 | 用途 | 来源 | 协议说明 |
| --- | --- | --- | --- |
| Next.js | 前端框架 | https://nextjs.org | MIT License |
| React | UI 构建 | https://react.dev | MIT License |
| TypeScript | 类型系统 | https://www.typescriptlang.org | Apache-2.0 License |
| Tailwind CSS | 样式系统 | https://tailwindcss.com | MIT License |
| lucide-react | 图标组件 | https://lucide.dev | ISC License |
| Express | 后端框架 | https://expressjs.com | MIT License |
| PostgreSQL | 数据库 | https://www.postgresql.org | PostgreSQL License |
| ws | WebSocket 客户端/服务端 | https://github.com/websockets/ws | MIT License |
| bcryptjs | 密码加密 | https://github.com/dcodeIO/bcrypt.js | MIT License |
| jsonwebtoken | Token 鉴权 | https://github.com/auth0/node-jsonwebtoken | MIT License |

提交说明：

正式提交文档中应保留本表，并根据最终 `package.json` 版本补充具体版本号。

## 2. AI 工具与服务

### 2.1 讯飞 Spark X

用途：

- 学习画像生成。
- 学习路径规划。
- 资源包生成。
- 阅读、听力、写作、翻译相关 AI 讲解。
- 个性化题目生成。

接入方式：

- 后端统一通过 `backend/src/routes/reviewAI.ts` 调用。
- 短任务可路由到 Spark X1.5。
- 长任务可路由到 Spark X2。
- 前端统一通过 `frontend/src/utils/aiClient.ts` 调用后端代理。

配置示例：

```env
LLM_PROVIDER=spark-x
SPARK_X_APP_ID=你的应用ID
SPARK_X_API_KEY=你的APIKey
SPARK_X_API_SECRET=你的APISecret
SPARK_X_SHORT_WS_URL=wss://spark-api.xf-yun.com/v1/x1
SPARK_X_LONG_WS_URL=wss://spark-api.xf-yun.com/x2
SPARK_X_DOMAIN=spark-x
```

### 2.2 讯飞 MaaS / OpenAI-compatible 接口

用途：

- 作为大模型文本生成调试接口。
- 用于学习画像、AI 反馈、资源生成等文本任务。

说明：

如果比赛环境要求优先使用科大讯飞工具，可将默认服务切换到讯飞 Spark X 或讯飞 MaaS。

### 2.3 讯飞 AI 数字人格 / 角色模拟

用途：

- IELTS 口语考试官模拟。
- TOEFL 口语教练模拟。
- 校园场景英语角色扮演。

功能目标：

- 用户语音输入。
- 用户输入字幕。
- AI 角色文本回复。
- AI 语音输出。
- AI 回复字幕展示。

后端相关文件：

- `backend/src/routes/speakingCoach.ts`

## 3. AI Coding 工具说明

开发过程中使用 AI Coding 工具辅助完成：

- 需求拆解。
- 代码生成与重构。
- Bug 定位。
- Prompt 优化。
- 文档草拟。
- 测试用例设计。

说明口径：

AI Coding 工具仅作为开发辅助，最终代码由团队成员审核、运行和修改。项目中涉及用户数据、API Key 和服务配置的内容均通过环境变量管理，提交时不应公开真实密钥。

## 4. 防幻觉与安全约束

系统采取以下措施降低 AI 风险：

- 所有 AI prompt 集中在 `frontend/src/data/aiPrompts.ts` 维护。
- 后端通过 `backend/src/utils/aiSpeed.ts` 对不同任务设置 system/user 输入上限和 maxTokens。
- JSON 任务要求结构化输出，并通过解析器校验。
- 个性化出题、学习路径、画像生成均提供本地 fallback。
- 安全审核智能体检查资源风险。
- 不声称官方预测分数。
- 不编造考试政策、报名时间、官方真题来源。
- AI 生成题目标注为“非官方真题”。

## 5. 数据与资源说明

项目包含自建和整理后的学习资源：

- CET-4 / CET-6 题库 JSON。
- CET-4 / CET-6 翻译题库 JSON。
- IELTS Mini PDF、音频和文本索引。
- IELTS 听力 Section JSON。
- TOEFL 阅读模拟题 JSON。
- 考研/托福词汇 JSON。

注意：

如果使用公开考试资料，正式提交前应在文档中说明来源、授权或仅用于本地演示，不直接公开传播受版权保护的原始材料。

