#!/usr/bin/env python3
"""
将 Cambridge IELTS 05 中 Test 1 Reading 段落解析为 MinerU JSON。

用法:
  export MINERU_MODEL_SOURCE=modelscope
  python3 scripts/convert_test1_reading_to_json.py

可选环境变量:
  READING_START_PAGE  0-based 起始页，默认 15
  READING_END_PAGE    0-based 结束页（含），默认 26
"""

from __future__ import annotations

import os
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PDF_PATH = ROOT / "Cambridge-IELTS-05.pdf"
OUTPUT_DIR = ROOT / "output" / "cambridge-ielts-05-test1-reading"
MINERU_ROOT = Path("/Users/linshiwei/Desktop/MinerU-master")

# 纸质书 Test 1 Reading 约在 Listening 之后；扫描版 PDF 需按实际 OCR 微调
DEFAULT_START = int(os.environ.get("READING_START_PAGE", "15"))
DEFAULT_END = int(os.environ.get("READING_END_PAGE", "26"))


def run_mineru(start_page: int, end_page: int) -> None:
    env = os.environ.copy()
    env.setdefault("MINERU_MODEL_SOURCE", "modelscope")
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    cmd = [
        sys.executable,
        "-m",
        "mineru.cli.client",
        "-p",
        str(PDF_PATH),
        "-o",
        str(OUTPUT_DIR),
        "-b",
        "pipeline",
        "-l",
        "en",
        "-m",
        "ocr",
        "-s",
        str(start_page),
        "-e",
        str(end_page),
    ]
    print("Running:", " ".join(cmd))
    subprocess.run(cmd, cwd=str(MINERU_ROOT), env=env, check=True)


def find_json_files() -> list[Path]:
    return sorted(
        p
        for p in OUTPUT_DIR.rglob("*.json")
        if p.name.endswith(
            ("_middle.json", "_content_list.json", "_content_list_v2.json", "_model.json")
        )
    )


def copy_primary_json() -> None:
    """将主要 JSON 复制到固定文件名，便于下游使用。"""
    stem = PDF_PATH.stem
    for parse_dir in OUTPUT_DIR.rglob("auto"):
        if not parse_dir.is_dir():
            continue
        for suffix, out_name in (
            ("_middle.json", "test1_reading_middle.json"),
            ("_content_list.json", "test1_reading_content_list.json"),
        ):
            src = parse_dir / f"{stem}{suffix}"
            if src.exists():
                dst = OUTPUT_DIR / out_name
                shutil.copy2(src, dst)
                print(f"Copied -> {dst}")


def main() -> None:
    if not PDF_PATH.is_file():
        sys.exit(f"PDF not found: {PDF_PATH}")
    if not MINERU_ROOT.is_dir():
        sys.exit(f"MinerU repo not found: {MINERU_ROOT}")

    start, end = DEFAULT_START, DEFAULT_END
    print(f"PDF: {PDF_PATH}")
    print(f"Pages (0-based): {start} .. {end}")
    run_mineru(start, end)
    files = find_json_files()
    if not files:
        sys.exit("No JSON output found. Try adjusting READING_START_PAGE / READING_END_PAGE.")
    print("\nGenerated JSON:")
    for f in files:
        print(f"  {f}")
    copy_primary_json()
    print("\nDone.")


if __name__ == "__main__":
    main()
