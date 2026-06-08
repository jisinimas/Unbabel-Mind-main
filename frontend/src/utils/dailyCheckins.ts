import type { ExamModeId } from '@/types/learning';
import type { DailyTaskCompletion } from '@/types/dailyStudyTask';
import { getTodayDateValue } from '@/utils/studyPlanning';

const CHECKINS_KEY = 'english-atlas-daily-checkins';

/**
 * 读取全部打卡记录，按时间倒序。
 */
export const loadDailyCheckins = (): DailyTaskCompletion[] => {
  if (typeof window === 'undefined') return [];

  try {
    const raw = window.localStorage.getItem(CHECKINS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed
      .filter(
        (entry): entry is DailyTaskCompletion =>
          Boolean(entry?.date && entry?.pathItemId && entry?.examType && entry?.completedAt)
      )
      .sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime());
  } catch {
    return [];
  }
};

/**
 * 持久化打卡记录。
 */
export const saveDailyCheckins = (records: DailyTaskCompletion[]) => {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(CHECKINS_KEY, JSON.stringify(records.slice(0, 200)));
};

/**
 * 判断指定路径项在指定日期是否已打卡。
 */
export const isPathItemCompletedOnDate = (
  examType: ExamModeId,
  pathItemId: string,
  date = getTodayDateValue()
) =>
  loadDailyCheckins().some(
    record => record.examType === examType && record.pathItemId === pathItemId && record.date === date
  );

/**
 * 写入当日路径打卡。
 */
export const markPathItemComplete = ({
  examType,
  pathItemId,
  completedItemIds,
  minutesUsed
}: {
  examType: ExamModeId;
  pathItemId: string;
  completedItemIds: string[];
  minutesUsed: number;
}): DailyTaskCompletion => {
  const date = getTodayDateValue();
  const existing = loadDailyCheckins().filter(
    record => !(record.examType === examType && record.pathItemId === pathItemId && record.date === date)
  );

  const entry: DailyTaskCompletion = {
    id: `${examType}-${pathItemId}-${date}`,
    date,
    examType,
    pathItemId,
    completedAt: new Date().toISOString(),
    completedItemIds,
    minutesUsed: Math.max(0, Math.round(minutesUsed))
  };

  saveDailyCheckins([entry, ...existing]);
  return entry;
};

/**
 * 计算连续打卡天数（含今天）。
 */
export const getCheckinStreakDays = (examType: ExamModeId): number => {
  const records = loadDailyCheckins().filter(record => record.examType === examType);
  if (records.length === 0) return 0;

  const uniqueDates = Array.from(new Set(records.map(record => record.date))).sort((a, b) => b.localeCompare(a));
  const today = getTodayDateValue();
  let cursor = uniqueDates.includes(today) ? today : '';

  if (!cursor) {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayValue = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;
    if (!uniqueDates.includes(yesterdayValue)) return 0;
    cursor = yesterdayValue;
  }

  let streak = 0;
  const dateSet = new Set(uniqueDates);

  while (cursor && dateSet.has(cursor)) {
    streak += 1;
    const parsed = new Date(`${cursor}T00:00:00`);
    parsed.setDate(parsed.getDate() - 1);
    cursor = `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, '0')}-${String(parsed.getDate()).padStart(2, '0')}`;
  }

  return streak;
};

/**
 * 今日是否已有任意打卡。
 */
export const hasCheckinToday = (examType: ExamModeId) => {
  const today = getTodayDateValue();
  return loadDailyCheckins().some(record => record.examType === examType && record.date === today);
};
