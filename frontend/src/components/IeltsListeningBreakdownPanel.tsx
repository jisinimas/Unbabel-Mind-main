'use client';

import { BookOpen, Download, Headphones, ShieldCheck } from 'lucide-react';
import {
  formatIeltsMiniDuration,
  groupIeltsMiniTracksByTest,
  ieltsMiniManifest
} from '@/data/ieltsMini';
import { getDownloadFileName, getSafeStaticResourceUrl } from '@/utils/staticResources';

type IeltsListeningBreakdownPanelProps = {
  language: 'zh' | 'en';
};

const getCopy = (language: 'zh' | 'en') =>
  language === 'zh'
    ? {
        eyebrow: 'IELTS Listening',
        title: '听力拆解音频库',
        description: 'Cambridge IELTS 4-6 的全部听力音频已集中到这里，按套册、Test 和 Section 分组，支持在线播放和下载音频。',
        books: '套册',
        tracks: '音频',
        tests: '测试组',
        test: '套题',
        section: '部分',
        source: '来源',
        duration: '时长',
        downloadAudio: '下载音频',
        resourceUnavailable: '资源暂不可用',
        safety: '授权提示',
        safetyNote: '本地导入音频用于学习演示；公开发布或参赛提交前，请补充来源、授权说明，或替换为自建/已授权音频。'
      }
    : {
        eyebrow: 'IELTS Listening',
        title: 'Listening breakdown audio bank',
        description:
          'All Cambridge IELTS 4-6 listening tracks are grouped here by book, test, and section, with inline playback and audio download.',
        books: 'Books',
        tracks: 'Tracks',
        tests: 'Test groups',
        test: 'Test',
        section: 'Section',
        source: 'Source',
        duration: 'Duration',
        downloadAudio: 'Download audio',
        resourceUnavailable: 'Resource unavailable',
        safety: 'License note',
        safetyNote:
          'These locally imported audio files are for learning demos. Before public release or competition submission, add source/license notes or replace them with self-built or authorized audio.'
      };

export function IeltsListeningBreakdownPanel({ language }: IeltsListeningBreakdownPanelProps) {
  const copy = getCopy(language);
  const testGroupCount = ieltsMiniManifest.books.reduce((count, book) => {
    const testNumbers = new Set(book.listeningTracks.map(track => track.test));
    return count + testNumbers.size;
  }, 0);

  const renderDownloadLink = (url: string) => {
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
        className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
      >
        <Download className="h-4 w-4" />
        {copy.downloadAudio}
      </a>
    );
  };

  return (
    <section className="mt-6 rounded-lg border border-slate-200 bg-white p-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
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
            <p className="text-lg font-semibold text-slate-950">{testGroupCount}</p>
            <p className="text-[11px] uppercase tracking-normal text-slate-500">{copy.tests}</p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
            <p className="text-lg font-semibold text-slate-950">{ieltsMiniManifest.summary.listeningTrackCount}</p>
            <p className="text-[11px] uppercase tracking-normal text-slate-500">{copy.tracks}</p>
          </div>
        </div>
      </div>

      <div className="mt-6 space-y-5">
        {ieltsMiniManifest.books.map(book => {
          const tracksByTest = groupIeltsMiniTracksByTest(book);

          return (
            <article key={book.id} className="rounded-lg border border-slate-200 bg-slate-50 p-5">
              <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                <div>
                  <p className="inline-flex items-center gap-2 text-xs uppercase tracking-normal text-slate-500">
                    <BookOpen className="h-4 w-4" />
                    {book.sourceTitle}
                  </p>
                  <h3 className="mt-2 text-xl font-semibold text-slate-950">{book.title}</h3>
                </div>
                <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs text-slate-500">
                  {book.listeningTracks.length} {copy.tracks}
                </span>
              </div>

              <div className="mt-4 grid gap-4 xl:grid-cols-2">
                {Object.entries(tracksByTest).map(([test, tracks]) => (
                  <div key={`${book.id}-${test}`} className="rounded-lg border border-slate-200 bg-white p-4">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-sm font-semibold text-slate-950">
                        {copy.test} {test}
                      </p>
                      <span className="text-xs text-slate-400">
                        {tracks.length} {copy.tracks}
                      </span>
                    </div>

                    <div className="mt-3 space-y-3">
                      {tracks.map(track => {
                        const safeTrackUrl = getSafeStaticResourceUrl(track.url);

                        return (
                          <div key={track.id} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                            <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                              <div>
                                <p className="inline-flex items-center gap-2 text-sm font-semibold text-slate-800">
                                  <Headphones className="h-4 w-4 text-emerald-600" />
                                  {copy.section} {track.section}
                                </p>
                                <p className="mt-1 text-xs text-slate-500">
                                  {copy.duration}: {formatIeltsMiniDuration(track.durationSeconds)} · {copy.source}: {track.sourceName}
                                </p>
                              </div>
                              {renderDownloadLink(track.url)}
                            </div>

                            <div className="mt-3">
                              {safeTrackUrl ? (
                                <audio controls src={safeTrackUrl} className="w-full">
                                  {copy.resourceUnavailable}
                                </audio>
                              ) : (
                                <div className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-500">
                                  {copy.resourceUnavailable}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </article>
          );
        })}
      </div>

      <div className="mt-5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-7 text-amber-800">
        <div className="flex items-center gap-2 font-semibold">
          <ShieldCheck className="h-4 w-4" />
          {copy.safety}
        </div>
        <p className="mt-1">{copy.safetyNote}</p>
      </div>
    </section>
  );
}
