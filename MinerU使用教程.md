# MinerU 使用教程

> 完整版文档见：[docs/zh/usage/mineru_使用教程.md](docs/zh/usage/mineru_使用教程.md)

本文件为仓库根目录快捷入口，便于在 Finder 中直接打开阅读。

---

## 快速开始

```bash
cd /path/to/MinerU-master
export MINERU_MODEL_SOURCE=modelscope

python3 -m mineru.cli.client \
  -p "你的文件.pdf" \
  -o "输出目录" \
  -b pipeline \
  -l ch
```

## 输出 JSON 位置

```text
输出目录/<文件名>/auto/<文件名>_middle.json
输出目录/<文件名>/auto/<文件名>_content_list.json
```

## 详细内容

请参阅 **[docs/zh/usage/mineru_使用教程.md](docs/zh/usage/mineru_使用教程.md)**，包含：

- 安装与模型下载
- 单文件 / 批量解析
- 参数说明与后端选择
- WebUI / API 用法
- 雅思mini 示例
- 常见问题
