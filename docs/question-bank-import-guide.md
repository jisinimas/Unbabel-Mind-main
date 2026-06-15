# Question Bank Import Guide

English Atlas 题库建议优先使用结构化 JSON。JSON 能直接进入画像分析、错题标签、资源推荐和多智能体生成流程。

## 推荐目录

```text
frontend/public/static/question-bank/
├── question-bank.schema.json
├── postgrad-sample.json
└── your-question-bank.json
```

## 兼容静态三文件题组

阅读和听力的传统练习页仍兼容 `txt + _q.json + _e.json` 三文件结构，适合快速接入一套真题或自编题：

```text
frontend/public/static/
├── reading/
│   ├── 20_1.txt       # 原文，第一行为标题
│   ├── 20_1_q.json    # 题目、选项和标准答案
│   └── 20_1_e.json    # 每题证据句或预写解析
└── listening/
    ├── 20_1.txt       # 听力原文，第一行为标题
    ├── 20_1_q.json
    └── 20_1_e.json
```

建议每道题都补充 `_e.json`。它不仅用于提交后的答案解释，也能作为“还不会？”二次讲解、本地 fallback 解析和错题复盘的可信依据，避免临时让 AI 编造证据。

## 字段说明

| 字段 | 说明 |
| --- | --- |
| `id` | 稳定唯一编号，例如 `postgrad-reading-2024-text1` |
| `exam` | 考试轨道：`cet4`、`cet6`、`postgrad`、`ielts`、`toefl` |
| `section` | 题型模块：`reading`、`listening`、`writing`、`translation`、`cloze`、`new-format` 等 |
| `source` | 来源：`self-built`、`licensed`、`public-domain`、`generated-sample` |
| `difficulty` | 难度：`foundation`、`standard`、`advanced` |
| `skills` | 技能标签，用于推荐和错题分析 |
| `questions` | 题目数组，每题包含题干、选项、答案、解析和技能标签 |
| `safetyNote` | 来源、版权或安全说明，便于比赛文档引用 |

## CSV 列名

如果先用 Excel 或 CSV 整理，可以使用这些列名：

```text
exam,section,year,title,source,difficulty,estimated_minutes,passage,transcript,prompt,question_id,question_type,stem,option_a,option_b,option_c,option_d,answer,explanation,skills,safety_note
```

后续导入时可以把同一篇文章的多行题目合并成一个 JSON 题组。

## 来源标注

- 自编题：使用 `source: "self-built"`。
- AI 生成样例：使用 `source: "generated-sample"`，并在 `safetyNote` 标注“系统生成练习题”。
- 真题或版权材料：需要确认授权，建议使用 `source: "licensed"` 并保留来源说明。
