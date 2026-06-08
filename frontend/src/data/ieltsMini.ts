import manifest from '../../public/static/ielts-mini/manifest.json';
import type { IeltsMiniBook, IeltsMiniManifest, IeltsMiniListeningTrack } from '@/types/ieltsMini';

export const ieltsMiniManifest = manifest as IeltsMiniManifest;

export const formatIeltsMiniDuration = (seconds: number | null) => {
  if (!seconds || seconds <= 0) return '未知时长';

  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.round(seconds % 60);

  return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
};

export const groupIeltsMiniTracksByTest = (book: IeltsMiniBook) =>
  book.listeningTracks.reduce<Record<number, IeltsMiniListeningTrack[]>>((groups, track) => {
    const current = groups[track.test] ?? [];
    groups[track.test] = [...current, track].sort((a, b) => a.section - b.section);
    return groups;
  }, {});

export const getIeltsMiniTextStatus = (textChars: number, language: 'zh' | 'en' = 'zh') => {
  if (textChars >= 1000) return language === 'zh' ? '可索引' : 'Indexable';
  if (textChars > 0) return language === 'zh' ? '部分可索引' : 'Partly indexable';
  return language === 'zh' ? '扫描版' : 'Scanned PDF';
};
