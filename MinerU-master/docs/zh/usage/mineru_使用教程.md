# MinerU 使用教程

本文档介绍如何在本地使用 MinerU，将 PDF、图片、Office 等文档解析为 **Markdown** 与 **JSON**。示例路径以本仓库（`MinerU-master`）为准，可按需替换为你的实际路径。

---

## 目录

- [环境要求](#环境要求)
- [安装与首次配置](#安装与首次配置)
- [命令行快速使用](#命令行快速使用)
- [输出文件说明](#输出文件说明)
- [常用参数](#常用参数)
- [解析后端选择](#解析后端选择)
- [图形界面与 API](#图形界面与-api)
- [本仓库「雅思mini」示例](#本仓库雅思mini示例)
- [环境自检](#环境自检)
- [常见问题](#常见问题)
- [延伸阅读](#延伸阅读)

---

## 环境要求

- **Python**：3.10 ~ 3.13（本机示例为 3.13）
- **操作系统**：macOS / Linux / Windows
- **磁盘空间**：首次使用需下载数 GB 模型（建议预留 10GB+）
- **算力**：`pipeline` 后端可在 CPU 上运行；`hybrid` / `vlm` 后端建议使用 GPU 或 Apple Silicon（MPS）

---

## 安装与首次配置

### 1. 安装 MinerU（含 pipeline 后端）

在仓库根目录执行：

```bash
cd /path/to/MinerU-master
pip3 install -e ".[pipeline]"
```

安装完成后，可用以下命令确认版本：

```bash
python3 -c "from mineru.version import __version__; print(__version__)"
```

### 2. 配置模型源（国内推荐）

MinerU 默认从 HuggingFace 拉取模型。国内网络不稳定时，建议使用 **ModelScope**：

```bash
export MINERU_MODEL_SOURCE=modelscope
```

建议写入 shell 配置以便长期生效：

```bash
echo 'export MINERU_MODEL_SOURCE=modelscope' >> ~/.zshrc
source ~/.zshrc
```

### 3. 预下载模型（可选）

首次解析时也会自动下载，也可提前执行：

```bash
python3 -m mineru.cli.models_download -s modelscope -m pipeline
```

模型默认缓存在：`~/.cache/modelscope/hub/models/OpenDataLab/PDF-Extract-Kit-1.0`

### 4. 命令行入口说明

若终端提示 `mineru: command not found`，请统一使用模块方式调用（效果相同）：

```bash
python3 -m mineru.cli.client
```

下文示例均使用该写法。

---

## 命令行快速使用

`mineru` CLI 会在未指定 `--api-url` 时自动启动本地临时 `mineru-api` 服务，无需手动另开服务。

### 基本语法

```bash
export MINERU_MODEL_SOURCE=modelscope

python3 -m mineru.cli.client \
  -p <输入路径> \
  -o <输出目录> \
  -b pipeline \
  -l <语言>
```

| 参数 | 必填 | 说明 |
|------|------|------|
| `-p`, `--path` | 是 | 单个文件或目录；支持 PDF、图片、DOCX、PPTX、XLSX |
| `-o`, `--output` | 是 | 结果输出目录 |
| `-b`, `--backend` | 否 | 解析后端，入门推荐 `pipeline` |
| `-l`, `--lang` | 否 | 文档语言，影响 OCR 准确率；中文 `ch`，英文 `en` |

### 解析单个 PDF

```bash
cd /path/to/MinerU-master
export MINERU_MODEL_SOURCE=modelscope

python3 -m mineru.cli.client \
  -p "path/to/document.pdf" \
  -o "output" \
  -b pipeline \
  -l ch
```

### 解析整个目录（批量）

```bash
python3 -m mineru.cli.client \
  -p "path/to/pdf_folder" \
  -o "output" \
  -b pipeline \
  -l ch
```

### 查看完整帮助

```bash
python3 -m mineru.cli.client --help
```

---

## 输出文件说明

以 PDF 文件 `document.pdf`、后端 `pipeline`、方法 `auto` 为例，输出目录结构为：

```text
output/
└── document/
    └── auto/
        ├── document_middle.json
        ├── document_content_list.json
        ├── document_content_list_v2.json
        ├── document_model.json
        ├── document.md
        ├── document_layout.pdf
        ├── document_span.pdf
        ├── document_origin.pdf
        └── images/
```

### JSON 文件用途

| 文件名 | 说明 |
|--------|------|
| `*_middle.json` | **结构化解析主结果**，含分页、段落、表格、公式等，适合二次开发与深度处理 |
| `*_content_list.json` | 按阅读顺序排列的内容块列表，适合 RAG 切片与检索 |
| `*_content_list_v2.json` | content list 的新版格式 |
| `*_model.json` | 布局检测等模型原始输出，多用于调试 |

### 其他文件

| 文件名 | 说明 |
|--------|------|
| `*.md` | 解析得到的 Markdown |
| `images/` | 从文档中提取的图片 |
| `*_layout.pdf` | 版面分析可视化 |
| `*_span.pdf` | 文本片段可视化（pipeline） |

更详细的字段说明见：[输出文件说明](../reference/output_files.md)。

---

## 常用参数

### 指定页码范围

页码从 **0** 开始：

```bash
python3 -m mineru.cli.client \
  -p "document.pdf" \
  -o "output" \
  -b pipeline \
  -s 0 \
  -e 9
```

`-s`：起始页；`-e`：结束页。

### 解析方式（pipeline / hybrid）

```bash
-m auto   # 默认，自动判断文本层或 OCR
-m txt    # 优先文本提取
-m ocr    # 强制 OCR（扫描件、图片型 PDF）
```

示例（扫描版 PDF）：

```bash
python3 -m mineru.cli.client \
  -p "scan.pdf" \
  -o "output" \
  -b pipeline \
  -m ocr \
  -l ch
```

### 关闭公式或表格解析

可缩短耗时、降低资源占用：

```bash
python3 -m mineru.cli.client \
  -p "document.pdf" \
  -o "output" \
  -b pipeline \
  -f false \
  -t false
```

| 参数 | 默认 | 说明 |
|------|------|------|
| `-f`, `--formula` | `true` | 是否解析公式 |
| `-t`, `--table` | `true` | 是否解析表格 |

### 连接已有 API 服务

若已手动启动 `mineru-api`，可指定地址，避免 CLI 重复拉起服务：

```bash
python3 -m mineru.cli.client \
  -p "document.pdf" \
  -o "output" \
  -b pipeline \
  --api-url http://127.0.0.1:8000
```

---

## 解析后端选择

| 后端 | 特点 | 适用场景 |
|------|------|----------|
| `pipeline` | 速度快、稳定、可 CPU、JSON 结构清晰 | 批量处理、本地入门、资源有限 |
| `hybrid-auto-engine` | 高精度，本地算力 | 复杂版面、默认推荐（未指定 `-b` 时） |
| `vlm-auto-engine` | 最高精度，需本地 VLM | 图表、复杂表格、多栏混排 |
| `hybrid-http-client` / `vlm-http-client` | 远程 OpenAI 兼容服务 | 本机算力不足时 |

入门与批量任务建议使用：

```bash
-b pipeline
```

高精度需求可尝试：

```bash
-b hybrid-auto-engine
```

---

## 图形界面与 API

### Gradio WebUI

```bash
python3 -m mineru.cli.gradio_app --server-port 7860
```

浏览器访问：<http://127.0.0.1:7860>，上传文件即可解析。

### FastAPI 服务

```bash
python3 -m mineru.cli.fast_api --host 127.0.0.1 --port 8000
```

- API 文档：<http://127.0.0.1:8000/docs>
- 同步解析：`POST /file_parse`
- 异步任务：`POST /tasks`，再查询 `GET /tasks/{task_id}/result`

CLI 指定 `--api-url` 时可复用该服务。

### 其他命令

| 命令 | 作用 |
|------|------|
| `python3 -m mineru.cli.models_download` | 下载 pipeline / vlm 模型 |
| `python3 -m mineru.cli.gradio_app` | 启动 Web 界面 |
| `python3 -m mineru.cli.fast_api` | 启动 REST API |
| `python3 -m mineru.cli.router` | 多 GPU / 多服务路由 |

### 在线版（免安装）

若不想本地部署，可使用官方在线工具：<https://mineru.net/>

---

## 本仓库「雅思mini」示例

仓库内 `雅思mini/` 目录含多份雅思相关 PDF（剑桥真题、写作资料等）。可按语言分批解析。

### 中文写作资料

```bash
cd /Users/linshiwei/Desktop/MinerU-master
export MINERU_MODEL_SOURCE=modelscope

python3 -m mineru.cli.client \
  -p "雅思mini/雅思作文资料" \
  -o "雅思mini_json" \
  -b pipeline \
  -l ch
```

### 英文剑桥真题（根目录下 PDF）

```bash
python3 -m mineru.cli.client \
  -p "雅思mini/剑桥雅思真题4.pdf" \
  -o "雅思mini_json" \
  -b pipeline \
  -l en
```

也可对单本文件重复上述命令，将 `-p` 换成对应文件名。

### 批量说明

- 约 14 个 PDF、合计约数百 MB 时，**全部跑完可能需要数小时**，请保持终端不中断。
- 中文资料用 `-l ch`，英文真题用 `-l en`，OCR 准确率更好。
- 结果目录示例：`雅思mini_json/<文件名>/auto/*.json`

---

## 环境自检

用自带 demo 快速验证环境是否正常：

```bash
cd /path/to/MinerU-master
export MINERU_MODEL_SOURCE=modelscope

python3 -m mineru.cli.client \
  -p demo/pdfs/demo1.pdf \
  -o /tmp/mineru_test \
  -b pipeline \
  -l en
```

成功后应能看到 JSON：

```bash
ls /tmp/mineru_test/demo1/auto/*.json
```

预期包含：`demo1_middle.json`、`demo1_content_list.json`、`demo1_model.json` 等。

---

## 常见问题

### 1. `mineru: command not found`

使用模块方式即可：

```bash
python3 -m mineru.cli.client -p ... -o ...
```

### 2. 首次运行非常慢

首次会下载并加载模型（数 GB），属正常现象。模型缓存后后续会明显加快。

### 3. 内存不足或进程被杀死

- 先单文件、小范围页码试跑（`-s` / `-e`）。
- 使用 `-b pipeline` 降低资源占用。
- 关闭公式/表格：`-f false -t false`。

### 4. 任务失败但日志信息很少

- 重新执行同一命令，观察终端完整输出。
- 先用 `demo/pdfs/demo1.pdf` 做环境自检。
- 确认 `MINERU_MODEL_SOURCE=modelscope` 已设置且网络可访问 ModelScope。

### 5. 只需要 JSON，不需要 Markdown

当前 CLI 会同时生成 Markdown 与 JSON。若仅需 JSON，可只使用输出目录中的 `*_middle.json` 或 `*_content_list.json`，忽略 `.md` 文件。

### 6. 配置文件

用户目录下的 `mineru.json` 可配置模型路径、LaTeX 分隔符等。模板见仓库根目录 `mineru.template.json`。详见 [快速使用](./quick_usage.md) 中的配置说明。

---

## 延伸阅读

| 文档 | 内容 |
|------|------|
| [快速使用](./quick_usage.md) | 官方快速入门 |
| [命令行工具](./cli_tools.md) | 完整 CLI 参数 |
| [输出文件说明](../reference/output_files.md) | JSON 字段与结构 |
| [模型源说明](./model_source.md) | HuggingFace / ModelScope / 本地模型 |
| [Docker 部署](../quick_start/docker_deployment.md) | 容器化部署 |

---

## 版本说明

本文档基于 MinerU **3.x** 编写（CLI 基于 `mineru-api` 编排）。若升级大版本，请以仓库内 `README_zh-CN.md` 与官方文档为准。
