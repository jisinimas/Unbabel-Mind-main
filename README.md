# English Atlas

English Atlas 是一个面向大学生英语备考的个性化学习资源生成网站，支持 CET-4、CET-6、考研英语、IELTS、TOEFL 五个学习轨道。项目目标是把“对话式学习画像、多智能体资源生成、学习路径规划、效果评估与安全审核”串成一条可演示的学习闭环。

## 当前能力

- 对话式画像构建：用户在 Profile 页面用自然语言与结构化行为选项描述基础、目标、短板和偏好，系统生成六维学习画像。
- 五个考试轨道：CET-4、CET-6、考研英语、IELTS、TOEFL 共用同一套画像和资源生成流程。
- 多智能体流程：诊断、规划、资源、辅导、批改、安全六个智能体阶段可视化执行。
- 个性化学习路径：Dashboard 根据考试轨道生成 7 日路径、当前任务和学习节奏。
- 资源生成展示：按考试结构生成词汇、阅读、听力、写作、翻译/口语、模拟题等资源卡；CET-4/6 不展示口语，考研英语初试不展示听力和口语。
- 内置题库准备：前端提供统一题库 schema、样例题库与工作台题库预览，便于后续导入自建题目。
- 雅思 Mini 题库：已把本地 `雅思mini` 目录中的剑桥雅思 PDF、听力音频和写作资料整理到雅思专区，生成网页资源索引和可检索文本文件。
- 动态画像更新：画像、目标分数、学习偏好、维度分数会同步到学习工作台。
- 双语界面与返回机制：全站提供中英文切换、返回上一页和回到首页控件。
- 多智能体真实流水线：Dashboard 调用诊断→规划→资源→辅导→批改→安全六阶段，资源与安全由 LLM 生成并审核，支持分段进度展示。
- 学习路径打卡：点击路径步骤 → 选择今日学习时长 → 题库智能推荐 → 完成打卡（路径打勾 + 连续天数）。
- 对话式画像 + 安全审核 + 做题画像回写：Profile 自然语言描述、安全智能体风险标记、练习记录触发画像校准。
- AI 接入：前端统一走 `aiClient`，后端 `reviewAI` 支持 OpenAI-compatible 与讯飞 WebSocket（`LLM_PROVIDER=xunfei-ws`）。

## 赛题对应关系

| 赛题要求 | 当前实现 |
| --- | --- |
| 对话式学习画像自主构建 | Profile 页自然语言输入 + 学习行为选项，抽取六维画像；维度名称会随考试结构适配，例如考研英语把听力/口语维度转为新题型逻辑与翻译表达 |
| 多智能体协同资源生成 | 六阶段真实 LLM 流水线 + 本地 Fallback，资源包持久化与安全审核 |
| 至少 5 类资源 | 已覆盖词汇、阅读、听力、写作、翻译/口语、模拟题等类型，并按考试轨道隐藏不存在的考试部分 |
| 个性化学习路径规划 | 每个考试轨道有独立 7 日路径与当前 prompt |
| 智能辅导 | 辅导智能体摘要展示于工作台，练习页保留阅读/听力/写作 AI 反馈 |
| 学习效果评估 | 做题记录本地 + AI 校准写回六维画像，批改智能体阶段联动生成流水线 |
| 防幻觉与安全 | 独立安全智能体审核，展示风险项与需引用来源 |

## 技术栈

- Frontend: Next.js 15, React 19, TypeScript, Tailwind CSS 4, lucide-react
- Backend: Node.js, Express, TypeScript
- Database: PostgreSQL
- Runtime: Docker Compose

## 快速启动

```bash
docker compose up -d --build
```

访问地址：

- Frontend: http://localhost:3000
- Backend health: http://localhost:3001/api/health

本地前端构建：

```bash
cd frontend
npm run build
```

## 主要目录

```text
frontend/src/app/page.tsx          首页与考试轨道选择
frontend/src/app/dashboard/page.tsx 学习工作台与多智能体流程
frontend/src/app/profile/page.tsx   对话式画像构建、行为选项与 token 配置
frontend/src/data/englishLearning.ts 考试轨道、智能体、资源类型和默认画像
frontend/src/data/ieltsMini.ts       雅思 Mini 题库 manifest 适配层
frontend/src/data/questionBank.ts    内置题库样例、统计和推荐函数
frontend/public/static/ielts-mini    雅思 Mini 网页资源目录
frontend/src/types/learning.ts      学习画像相关类型
frontend/src/types/questionBank.ts   题库数据结构
backend/src/routes/reviewAI.ts      LLM 文本生成代理接口
frontend/src/utils/agentPipeline.ts 多智能体编排流水线
frontend/src/components/MarkdownContent.tsx 资源 Markdown 渲染
frontend/src/utils/resourcePracticeRoutes.ts 资源/题库练习页路由
frontend/src/utils/dailyStudyTask.ts   当日题库推荐与路径项构建
frontend/src/utils/dailyCheckins.ts     学习路径打卡存储
frontend/src/components/DailyStudyTaskPanel.tsx 今日学习任务面板
docs/competition-gap-checklist.md   比赛补充清单
docs/competition-optimization-backlog.md  赛题优化待办（作品期）
scripts/prepare-ielts-mini.py       雅思 Mini PDF/音频整理脚本
```

## 雅思 Mini 题库整理

原始资料保留在项目根目录的 `雅思mini` 文件夹中。整理脚本会复制 PDF 与音频到 `frontend/public/static/ielts-mini`，抽取可索引文本，并生成 `manifest.json` 供前端和后续 LLM 检索使用。

```bash
/Users/linshiwei/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/bin/python3 scripts/prepare-ielts-mini.py
```

部分 PDF 是扫描版，文本抽取结果可能为空；界面会标注“扫描版/可索引”状态。公开发布或参赛提交前，请补充题库来源、授权说明，或替换为自建/已授权材料。

## 讯飞星火 / MaaS 接入

在 `backend/.env`（或 Docker 环境变量）中配置：

```env
LLM_PROVIDER=xunfei-ws
XUNFEI_APP_ID=你的应用ID
XUNFEI_API_KEY=你的APIKey
XUNFEI_API_SECRET=你的APISecret
XUNFEI_WS_URL=wss://maas-api.cn-huabei-1.xf-yun.com/v1.1/chat
LLM_MODEL=generalv3.5
```

也可使用 OpenAI-compatible 网关调试：`LLM_PROVIDER=openai-compatible` + `LLM_API_KEY` + `LLM_API_BASE_URL`。

## 仓库说明

- **English Atlas** 主应用：`frontend/` + `backend/`，参赛演示以此为准。
- **MinerU-master/**：PDF 解析工具链，仅用于整理雅思 Mini 等文档素材，非运行时依赖。
- 根目录 **雅思mini/**：原始题库资料，经 `scripts/prepare-ielts-mini.py` 整理后供前端索引。

## 提交前注意

本仓库由 IELTS 练习模板改造而来，工作台资源卡已统一跳转至现有阅读/听力/写作/口语练习页。赛题要求使用科大讯飞相关工具时，请将 `LLM_PROVIDER` 切换为 `xunfei-ws` 并在文档中标明工具名称、来源与协议。
