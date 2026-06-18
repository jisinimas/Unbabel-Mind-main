# 架构图与流程图草稿

本文件提供 Mermaid 图，可复制到支持 Mermaid 的 Markdown 编辑器、PPT 插件或在线 Mermaid 工具中导出图片。

## 1. 多智能体架构图

```mermaid
flowchart LR
  User["学生用户"] --> UI["English Atlas 前端工作台"]
  UI --> ProfileAgent["画像诊断智能体"]
  UI --> PlannerAgent["路径规划智能体"]
  UI --> ResourceAgent["资源生成智能体"]
  UI --> TutorAgent["辅导讲解智能体"]
  UI --> ReviewAgent["评估反馈智能体"]
  UI --> SafetyAgent["安全审核智能体"]

  ProfileAgent --> ProfileStore["六维学习画像"]
  PlannerAgent --> StudyPath["个性化学习路径"]
  ResourceAgent --> ResourcePack["学习资源包"]
  TutorAgent --> Feedback["错题讲解 / 写作翻译点评 / 口语反馈"]
  ReviewAgent --> PracticeRecord["做题记录与正确率"]
  SafetyAgent --> SafetyReport["风险提示与内容审核结果"]

  ProfileStore --> PlannerAgent
  PracticeRecord --> ReviewAgent
  ReviewAgent --> ProfileStore
  StudyPath --> ResourceAgent
  ResourcePack --> TutorAgent
  SafetyReport --> UI
```

图示说明：

多智能体架构展示系统内部角色分工。画像诊断智能体负责生成画像，路径规划智能体负责生成学习路径，资源生成智能体负责生成或组织学习资料，辅导讲解智能体负责答疑和解析，评估反馈智能体负责根据练习表现更新画像，安全审核智能体负责降低幻觉和违规风险。

## 2. 学习闭环流程图

```mermaid
flowchart TD
  A["学习前摸底"] --> B["生成六维学习画像"]
  B --> C["选择目标分数与考试时间"]
  C --> D["生成个性化学习路径"]
  D --> E["推荐今日学习任务"]
  E --> F["阅读 / 听力 / 写作 / 翻译 / 口语练习"]
  F --> G["提交答案并生成反馈"]
  G --> H["记录正确率、错题、用时和题型"]
  H --> I["评估反馈智能体分析学习效果"]
  I --> J["轻量微调学习画像"]
  J --> K["更新下一轮资源推荐"]
  K --> E
```

图示说明：

学习闭环说明系统不是一次性生成学习计划，而是根据学生持续产生的学习数据进行动态调整。学生越学习，系统越了解其薄弱项和进步趋势。

## 3. 系统技术架构图

```mermaid
flowchart TB
  Browser["浏览器 / 学生端"] --> Next["Next.js 前端"]
  Next --> Auth["登录注册 / Token 鉴权"]
  Next --> LocalStorage["localStorage：画像、做题记录、打卡状态"]
  Next --> API["Express 后端 API"]

  API --> DB["PostgreSQL 数据库"]
  API --> ReviewAI["AI 文本生成代理"]
  API --> SpeakingAPI["口语陪练代理"]

  ReviewAI --> SparkX["讯飞 Spark X1.5 / X2"]
  ReviewAI --> Maas["讯飞 MaaS / OpenAI-compatible"]
  SpeakingAPI --> Character["讯飞 AI 数字人格"]

  Next --> StaticResources["静态资源：PDF / 音频 / JSON 题库"]
  StaticResources --> IELTSMini["IELTS Mini 资源"]
  StaticResources --> QuestionBank["四六级 / 考研 / 托福题库"]
```

## 4. AI 调用安全流程图

```mermaid
flowchart TD
  A["前端发起 AI 请求"] --> B["统一 aiClient 封装"]
  B --> C["后端 reviewAI 代理"]
  C --> D["按 task 裁剪 system/user prompt"]
  D --> E["设置 maxTokens / temperature / timeout"]
  E --> F["调用讯飞大模型"]
  F --> G{"返回是否正常？"}
  G -- 是 --> H["解析 JSON 或清洗文本"]
  G -- 否 --> I["本地 fallback"]
  H --> J{"结构是否有效？"}
  J -- 是 --> K["渲染到页面"]
  J -- 否 --> I
  I --> K
```

## 5. PPT 使用建议

建议放入 PPT 的图：

- 第 5 页：多智能体架构图。
- 第 8 页：学习闭环流程图。
- 第 13 页：系统技术架构图。
- 第 12 页：AI 调用安全流程图。

导出建议：

- 使用浅色背景。
- 保留核心节点，避免文字太密。
- 每张图旁边配 2-3 条解释即可。

