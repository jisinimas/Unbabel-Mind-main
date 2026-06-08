#!/usr/bin/env python3
from __future__ import annotations

import json
import re
import shutil
import subprocess
from pathlib import Path
from typing import Any

from pypdf import PdfReader


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "雅思mini"
PUBLIC_ROOT = ROOT / "frontend" / "public" / "static" / "ielts-mini"

BOOKS = {
    "cambridge-4": {
        "title": "Cambridge IELTS 4",
        "sourcePdf": "剑桥雅思真题4.pdf",
        "audioDir": "04-剑桥雅思4",
    },
    "cambridge-5": {
        "title": "Cambridge IELTS 5",
        "sourcePdf": "剑桥雅思真题5.pdf",
        "audioDir": "05-剑桥雅思5",
    },
    "cambridge-6": {
        "title": "Cambridge IELTS 6",
        "sourcePdf": "剑桥雅思真题6.pdf",
        "audioDir": "06-剑桥雅思6",
    },
}

WRITING_PDFS = {
    "2022年1-4月大作文真题范文.pdf": "writing-2022-jan-apr-task2-samples",
    "7周突破雅思写作7分-杨凡.pdf": "seven-week-writing-band-7",
    "Ideas-for-IELTS-Topics.pdf": "ideas-for-ielts-topics",
    "剑桥图表题大全.pdf": "cambridge-chart-task-collection",
    "剑桥雅思写作高分范文.pdf": "cambridge-writing-high-score-samples",
    "过雅思写作6.5.pdf": "writing-band-6-5-guide",
    "雅思写作7分288词.pdf": "writing-band-7-288-words",
    "雅思写作7范文.pdf": "writing-band-7-samples",
    "雅思写作真经.pdf": "writing-classic-guide",
    "雅思写作词汇.pdf": "writing-vocabulary",
    "黑眼睛雅思写作教程.pdf": "black-eye-writing-course",
}


def public_url(path: Path) -> str:
    return "/" + str(path.relative_to(ROOT / "frontend" / "public")).replace("\\", "/")


def ensure_dirs() -> None:
    for folder in ["audio", "pdf/practice", "pdf/writing", "text"]:
        (PUBLIC_ROOT / folder).mkdir(parents=True, exist_ok=True)


def extract_pdf_text(source: Path, target: Path) -> tuple[int, int]:
    reader = PdfReader(str(source))
    chunks: list[str] = []
    for index, page in enumerate(reader.pages, start=1):
        try:
            text = page.extract_text() or ""
        except Exception:
            text = ""
        text = re.sub(r"[ \t]+", " ", text).strip()
        if text:
            chunks.append(f"--- page {index} ---\n{text}")

    target.write_text("\n\n".join(chunks), encoding="utf-8")
    return len(reader.pages), sum(len(chunk) for chunk in chunks)


def audio_duration_seconds(source: Path) -> float | None:
    try:
        result = subprocess.run(
            ["afinfo", str(source)],
            check=True,
            text=True,
            capture_output=True,
        )
    except Exception:
        return None

    match = re.search(r"estimated duration:\s*([0-9.]+)\s*sec", result.stdout)
    return round(float(match.group(1)), 1) if match else None


def parse_track(source: Path, book_id: str) -> dict[str, Any] | None:
    name = source.name
    patterns = [
        r"^\d+\.Test(?P<test>\d+)\.Section(?P<section>\d+)\.(?P<ext>mp3|m4a)$",
        r"^\d+_section(?P<test>\d+)-(?P<section>\d+)\.(?P<ext>mp3|m4a)$",
        r"^\d+_Test(?P<test>\d+)-s(?P<section>\d+)\.(?P<ext>mp3|m4a)$",
    ]

    for pattern in patterns:
        match = re.match(pattern, name, flags=re.IGNORECASE)
        if not match:
            continue

        test = int(match.group("test"))
        section = int(match.group("section"))
        ext = match.group("ext").lower()
        target = PUBLIC_ROOT / "audio" / book_id / f"{book_id}-test-{test}-section-{section}.{ext}"
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(source, target)

        return {
            "id": f"{book_id}-test-{test}-section-{section}",
            "bookId": book_id,
            "test": test,
            "section": section,
            "title": f"Test {test} Section {section}",
            "format": ext,
            "durationSeconds": audio_duration_seconds(source),
            "url": public_url(target),
            "sourceName": name,
        }

    return None


def prepare_books() -> list[dict[str, Any]]:
    books: list[dict[str, Any]] = []
    for book_id, config in BOOKS.items():
        source_pdf = SOURCE / config["sourcePdf"]
        target_pdf = PUBLIC_ROOT / "pdf" / "practice" / f"{book_id}.pdf"
        target_text = PUBLIC_ROOT / "text" / f"{book_id}.txt"
        shutil.copy2(source_pdf, target_pdf)
        page_count, text_chars = extract_pdf_text(source_pdf, target_text)

        audio_dir = SOURCE / config["audioDir"]
        tracks = [
            track
            for track in (parse_track(path, book_id) for path in sorted(audio_dir.iterdir()))
            if track is not None
        ]
        tracks.sort(key=lambda item: (item["test"], item["section"]))

        books.append({
            "id": book_id,
            "title": config["title"],
            "sourceTitle": config["sourcePdf"],
            "pdfUrl": public_url(target_pdf),
            "textUrl": public_url(target_text),
            "pageCount": page_count,
            "extractedTextChars": text_chars,
            "listeningTracks": tracks,
        })

    return books


def prepare_writing_resources() -> list[dict[str, Any]]:
    resources: list[dict[str, Any]] = []
    source_dir = SOURCE / "雅思作文资料"
    for source in sorted(source_dir.glob("*.pdf")):
        slug = WRITING_PDFS.get(source.name, re.sub(r"[^a-z0-9]+", "-", source.stem.lower()).strip("-"))
        target_pdf = PUBLIC_ROOT / "pdf" / "writing" / f"{slug}.pdf"
        target_text = PUBLIC_ROOT / "text" / f"{slug}.txt"
        shutil.copy2(source, target_pdf)
        page_count, text_chars = extract_pdf_text(source, target_text)
        resources.append({
            "id": slug,
            "title": source.stem,
            "sourceTitle": source.name,
            "pdfUrl": public_url(target_pdf),
            "textUrl": public_url(target_text),
            "pageCount": page_count,
            "extractedTextChars": text_chars,
        })

    return resources


def main() -> None:
    if not SOURCE.exists():
        raise SystemExit(f"Source folder not found: {SOURCE}")

    ensure_dirs()
    books = prepare_books()
    writing_resources = prepare_writing_resources()
    listening_track_count = sum(len(book["listeningTracks"]) for book in books)
    manifest = {
        "id": "ielts-mini",
        "title": "雅思 Mini 题库",
        "description": "Cambridge IELTS 4-6 practice PDFs, listening audio, and writing resources prepared for the IELTS track.",
        "sourceFolder": "雅思mini",
        "books": books,
        "writingResources": writing_resources,
        "summary": {
            "bookCount": len(books),
            "practicePdfCount": len(books),
            "writingPdfCount": len(writing_resources),
            "listeningTrackCount": listening_track_count,
            "pdfCount": len(books) + len(writing_resources),
        },
        "safetyNote": "Local imported resources. Keep source and license notes in the project documentation before public distribution.",
    }

    manifest_path = PUBLIC_ROOT / "manifest.json"
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(manifest["summary"], ensure_ascii=False, indent=2))
    print(f"Wrote {manifest_path.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
