'use client';

import { useEffect, useState } from 'react';
import { FastLink } from '@/components/ui/FastLink';
import { ArrowUpRight, BookOpen, Download, Eye, FileText, Loader2, ShieldCheck, X } from 'lucide-react';
import {
  getIeltsMiniTextStatus,
  ieltsMiniManifest
} from '@/data/ieltsMini';
import type { IeltsMiniBook, IeltsMiniWritingResource } from '@/types/ieltsMini';
import { getDownloadFileName, getSafeStaticResourceUrl } from '@/utils/staticResources';

type IeltsMiniResourcePanelProps = {
  language: 'zh' | 'en';
};

type PreviewResource =
  | {
      kind: 'pdf';
      title: string;
      sourceTitle: string;
      url: string;
      resourceType: string;
      textUrl?: string;
      textAvailable?: boolean;
    }
  | {
      kind: 'text';
      title: string;
      sourceTitle: string;
      url: string;
      resourceType: string;
    };

const TEXT_PREVIEW_LIMIT = 800;

const getCopy = (language: 'zh' | 'en') =>
  language === 'zh'
    ? {
        eyebrow: 'IELTS Mini 题库',
        title: '雅思 Mini 题库',
        description:
          '已把本地 PDF、文本索引与写作资料整理成网页可访问资源，可作为雅思专区的练习入口，也能作为后续 AI 检索、推荐和讲解的资源索引。',
        books: '真题套册',
        writingPacks: '写作资料',
        pdfs: 'PDF 资料',
        pages: '页',
        previewPdf: '预览 PDF',
        previewText: '预览文本',
        downloadPdf: '下载 PDF',
        downloadText: '下载文本',
        writingTitle: '写作资料',
        writingHeading: '雅思写作资料包',
        writingDescription: '范文、图表题、主题观点与写作词汇资料已单独归类。',
        source: '来源',
        fileType: '类型',
        close: '关闭',
        loadingPreview: '正在读取预览...',
        resourceUnavailable: '资源暂不可用',
        openInNewTab: '新窗口打开',
        pdfPreviewFallback: '内嵌预览未显示时，请用新窗口打开 PDF。',
        practicePdf: '真题 PDF',
        writingPdf: '写作 PDF',
        textIndex: '文本索引',
        safety: '授权提示',
        safetyNote: '本地导入资料用于学习演示；公开发布或参赛提交前，请补充来源、授权说明，或替换为自建/已授权题库。',
        emptyText: '暂无可索引文本',
        readingGuide: '阅读导引练习',
        listeningPractice: '听力拆解练习',
        writingPractice: '写作练习',
        scannedHint: 'PDF 为扫描版；Test 1 阅读已整理为可检索文本，完整练习请进入阅读导引。'
      }
    : {
        eyebrow: 'IELTS Mini bank',
        title: 'IELTS Mini question bank',
        description:
          'Local PDFs, text indexes, and writing resources have been organized as browser-ready resources for IELTS practice, future AI retrieval, recommendations, and explanations.',
        books: 'Practice books',
        writingPacks: 'Writing packs',
        pdfs: 'PDF resources',
        pages: 'pages',
        previewPdf: 'Preview PDF',
        previewText: 'Preview text',
        downloadPdf: 'Download PDF',
        downloadText: 'Download text',
        writingTitle: 'Writing resources',
        writingHeading: 'IELTS writing pack',
        writingDescription: 'Samples, chart tasks, topic ideas, and vocabulary references are grouped separately.',
        source: 'Source',
        fileType: 'Type',
        close: 'Close',
        loadingPreview: 'Loading preview...',
        resourceUnavailable: 'Resource unavailable',
        openInNewTab: 'Open in new tab',
        pdfPreviewFallback: 'If the embedded preview is blank, open the PDF in a new tab.',
        practicePdf: 'Practice PDF',
        writingPdf: 'Writing PDF',
        textIndex: 'Text index',
        safety: 'License note',
        safetyNote:
          'These locally imported materials are for learning demos. Before public release or competition submission, add source/license notes or replace them with self-built or authorized materials.',
        emptyText: 'No indexable text',
        readingGuide: 'Reading guide practice',
        listeningPractice: 'Listening breakdown',
        writingPractice: 'Writing practice',
        scannedHint:
          'The PDF is scanned. Test 1 reading has been compiled as searchable text; use the reading guide for full practice.'
      };

export function IeltsMiniResourcePanel({ language }: IeltsMiniResourcePanelProps) {
  const copy = getCopy(language);
  const [previewResource, setPreviewResource] = useState<PreviewResource | null>(null);
  const [textPreview, setTextPreview] = useState({
    loading: false,
    error: '',
    content: ''
  });

  useEffect(() => {
    if (previewResource?.kind !== 'text') {
      setTextPreview({ loading: false, error: '', content: '' });
      return;
    }

    const controller = new AbortController();
    const safeTextUrl = getSafeStaticResourceUrl(previewResource.url);

    if (!safeTextUrl) {
      setTextPreview({ loading: false, error: copy.resourceUnavailable, content: '' });
      return;
    }

    setTextPreview({ loading: true, error: '', content: '' });

    fetch(safeTextUrl, { signal: controller.signal })
      .then(response => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.text();
      })
      .then(text => {
        const content =
          text.length > TEXT_PREVIEW_LIMIT ? `${text.slice(0, TEXT_PREVIEW_LIMIT).trimEnd()}...` : text;
        setTextPreview({ loading: false, error: '', content });
      })
      .catch(error => {
        if (error instanceof DOMException && error.name === 'AbortError') return;
        setTextPreview({ loading: false, error: copy.resourceUnavailable, content: '' });
      });

    return () => controller.abort();
  }, [copy.resourceUnavailable, previewResource]);

  const openBookPdfPreview = (book: IeltsMiniBook) => {
    setPreviewResource({
      kind: 'pdf',
      title: book.title,
      sourceTitle: book.sourceTitle,
      url: book.pdfUrl,
      resourceType: copy.practicePdf,
      textUrl: book.textUrl,
      textAvailable: book.extractedTextChars > 0
    });
  };

  const openWritingPdfPreview = (resource: IeltsMiniWritingResource) => {
    setPreviewResource({
      kind: 'pdf',
      title: resource.title,
      sourceTitle: resource.sourceTitle,
      url: resource.pdfUrl,
      resourceType: copy.writingPdf,
      textUrl: resource.textUrl,
      textAvailable: resource.extractedTextChars > 0
    });
  };

  const openTextPreview = (resource: IeltsMiniBook | IeltsMiniWritingResource, resourceType = copy.textIndex) => {
    setPreviewResource({
      kind: 'text',
      title: resource.title,
      sourceTitle: resource.sourceTitle,
      url: resource.textUrl,
      resourceType
    });
  };

  const renderDownloadLink = (url: string, label: string, variant: 'dark' | 'light' = 'light') => {
    const safeUrl = getSafeStaticResourceUrl(url);

    if (!safeUrl) {
      return (
        <span className="inline-flex items-center rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-400">
          {copy.resourceUnavailable}
        </span>
      );
    }

    return (
      <a
        href={safeUrl}
        download={getDownloadFileName(safeUrl)}
        className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition ${
          variant === 'dark'
            ? 'bg-slate-950 text-white hover:bg-slate-800'
            : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-300'
        }`}
      >
        <Download className="h-4 w-4" />
        {label}
      </a>
    );
  };

  const renderOpenPdfLink = (url: string) => {
    const safeUrl = getSafeStaticResourceUrl(url);
    if (!safeUrl) return null;

    return (
      <a
        href={safeUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-slate-300"
      >
        {copy.openInNewTab}
        <ArrowUpRight className="h-4 w-4" />
      </a>
    );
  };

  return (
    <section className="mt-6 rounded-lg border border-slate-200 bg-white p-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="max-w-3xl">
          <p className="text-[11px] uppercase tracking-normal text-slate-500">{copy.eyebrow}</p>
          <h2 className="mt-2 text-2xl font-semibold text-slate-950">{copy.title}</h2>
          <p className="mt-2 text-sm leading-7 text-slate-600">{copy.description}</p>
        </div>
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
            <p className="text-lg font-semibold text-slate-950">{ieltsMiniManifest.summary.bookCount}</p>
            <p className="text-[11px] uppercase tracking-normal text-slate-500">{copy.books}</p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
            <p className="text-lg font-semibold text-slate-950">{ieltsMiniManifest.summary.writingPdfCount}</p>
            <p className="text-[11px] uppercase tracking-normal text-slate-500">{copy.writingPacks}</p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
            <p className="text-lg font-semibold text-slate-950">{ieltsMiniManifest.summary.pdfCount}</p>
            <p className="text-[11px] uppercase tracking-normal text-slate-500">{copy.pdfs}</p>
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-3">
        {ieltsMiniManifest.books.map(book => {
          const textStatus = getIeltsMiniTextStatus(book.extractedTextChars, language);

          return (
            <article key={book.id} className="rounded-lg border border-slate-200 bg-slate-50 p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-xs uppercase tracking-normal text-slate-500">
                    <BookOpen className="h-4 w-4" />
                    {book.pageCount ? `${book.pageCount} ${copy.pages}` : textStatus}
                  </div>
                  <h3 className="mt-2 text-lg font-semibold text-slate-950">{book.title}</h3>
                </div>
                <span className="rounded-full border border-slate-200 bg-white px-2 py-1 text-[11px] text-slate-500">
                  {textStatus}
                </span>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => openBookPdfPreview(book)}
                  className="inline-flex items-center gap-2 rounded-lg bg-slate-950 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
                >
                  <Eye className="h-4 w-4" />
                  {copy.previewPdf}
                </button>
                {renderOpenPdfLink(book.pdfUrl)}
                {renderDownloadLink(book.pdfUrl, copy.downloadPdf)}
                {book.extractedTextChars > 0 ? (
                  <button
                    type="button"
                    onClick={() => openTextPreview(book)}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-slate-300"
                  >
                    <FileText className="h-4 w-4" />
                    {copy.previewText}
                  </button>
                ) : (
                  <FastLink
                    href="/ielts/reading-guide"
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-slate-300"
                  >
                    <FileText className="h-4 w-4" />
                    {copy.emptyText}
                  </FastLink>
                )}
                {book.extractedTextChars > 0 && renderDownloadLink(book.textUrl, copy.downloadText)}
                <FastLink
                  href={book.id === 'cambridge-5' ? '/ielts/reading-guide' : '/ielts/listening-breakdown'}
                  className="inline-flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 transition hover:border-emerald-300 hover:bg-emerald-100"
                >
                  {book.id === 'cambridge-5' ? copy.readingGuide : copy.listeningPractice}
                  <ArrowUpRight className="h-4 w-4" />
                </FastLink>
              </div>
              {book.id === 'cambridge-5' && (
                <p className="mt-3 text-xs leading-6 text-slate-500">{copy.scannedHint}</p>
              )}
            </article>
          );
        })}
      </div>

      <div className="mt-6 rounded-lg border border-slate-200 bg-slate-50 p-5">
        <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-normal text-slate-500">{copy.writingTitle}</p>
            <h3 className="mt-2 text-xl font-semibold text-slate-950">{copy.writingHeading}</h3>
          </div>
          <p className="max-w-2xl text-sm leading-7 text-slate-600">{copy.writingDescription}</p>
        </div>

        <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {ieltsMiniManifest.writingResources.map(resource => (
            <article key={resource.id} className="rounded-lg border border-slate-200 bg-white p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] uppercase tracking-normal text-slate-500">
                    {resource.pageCount ? `${resource.pageCount} ${copy.pages}` : copy.pdfs}
                  </p>
                  <h4 className="mt-2 text-sm font-semibold leading-6 text-slate-950">{resource.title}</h4>
                </div>
                <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] text-slate-500">
                  {getIeltsMiniTextStatus(resource.extractedTextChars, language)}
                </span>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => openWritingPdfPreview(resource)}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-white"
                >
                  <Eye className="h-4 w-4" />
                  {copy.previewPdf}
                </button>
                {renderOpenPdfLink(resource.pdfUrl)}
                {renderDownloadLink(resource.pdfUrl, copy.downloadPdf)}
                {resource.extractedTextChars > 0 && (
                  <button
                    type="button"
                    onClick={() => openTextPreview(resource)}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-white"
                  >
                    <FileText className="h-4 w-4" />
                    {copy.previewText}
                  </button>
                )}
                {resource.extractedTextChars > 0 && renderDownloadLink(resource.textUrl, copy.downloadText)}
                <FastLink
                  href="/writing/30/1"
                  className="inline-flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 transition hover:border-emerald-300 hover:bg-emerald-100"
                >
                  {copy.writingPractice}
                  <ArrowUpRight className="h-4 w-4" />
                </FastLink>
              </div>
            </article>
          ))}
        </div>
      </div>

      <div className="mt-5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-7 text-amber-800">
        <div className="flex items-center gap-2 font-semibold">
          <ShieldCheck className="h-4 w-4" />
          {copy.safety}
        </div>
        <p className="mt-1">{copy.safetyNote}</p>
      </div>

      {previewResource && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/55 px-4 py-6">
          <div className="max-h-[92vh] w-full max-w-5xl overflow-hidden rounded-lg border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4">
              <div>
                <p className="text-[11px] uppercase tracking-normal text-slate-500">{previewResource.resourceType}</p>
                <h3 className="mt-1 text-lg font-semibold text-slate-950">{previewResource.title}</h3>
                <div className="mt-2 flex flex-wrap gap-2 text-xs text-slate-500">
                  <span>
                    {copy.source}: {previewResource.sourceTitle}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPreviewResource(null)}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600 transition hover:bg-white hover:text-slate-950"
                aria-label={copy.close}
                title={copy.close}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[calc(92vh-88px)] overflow-y-auto p-5">
              {previewResource.kind === 'pdf' && (
                <div className="space-y-4">
                  {getSafeStaticResourceUrl(previewResource.url) ? (
                    <div className="h-[68vh] min-h-[360px] overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                      <object
                        data={getSafeStaticResourceUrl(previewResource.url)}
                        type="application/pdf"
                        title={previewResource.title}
                        className="h-full w-full"
                      >
                        <div className="flex h-full flex-col items-center justify-center gap-3 px-5 text-center text-sm text-slate-500">
                          <p>{copy.pdfPreviewFallback}</p>
                          {renderOpenPdfLink(previewResource.url)}
                        </div>
                      </object>
                    </div>
                  ) : (
                    <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-6 text-sm text-slate-500">
                      {copy.resourceUnavailable}
                    </div>
                  )}
                  <div className="flex flex-wrap gap-2">
                    {renderOpenPdfLink(previewResource.url)}
                    {renderDownloadLink(previewResource.url, copy.downloadPdf)}
                    {previewResource.textAvailable &&
                      previewResource.textUrl &&
                      renderDownloadLink(previewResource.textUrl, copy.downloadText)}
                  </div>
                </div>
              )}

              {previewResource.kind === 'text' && (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs font-semibold uppercase tracking-normal text-slate-500">
                      {copy.fileType}: {copy.textIndex}
                    </p>
                    {renderDownloadLink(previewResource.url, copy.downloadText)}
                  </div>
                  <div className="mt-4 min-h-40 rounded-lg border border-slate-200 bg-white p-4">
                    {textPreview.loading && (
                      <div className="flex items-center gap-2 text-sm text-slate-500">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        {copy.loadingPreview}
                      </div>
                    )}
                    {textPreview.error && <p className="text-sm text-rose-600">{textPreview.error}</p>}
                    {!textPreview.loading && !textPreview.error && (
                      <pre className="whitespace-pre-wrap text-sm leading-7 text-slate-700">{textPreview.content}</pre>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
