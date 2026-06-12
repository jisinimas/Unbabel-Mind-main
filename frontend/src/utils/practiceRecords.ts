import type { ExamModeId, PracticeRecord, PracticeSection } from '@/types/learning';

const PRACTICE_RECORDS_KEY = 'english-atlas-practice-records';
const MAX_STORED_RECORDS = 80;

const clampAccuracy = (value: number) => Math.max(0, Math.min(1, value));
const normalizeDifficulty = (value: unknown): PracticeRecord['difficulty'] | undefined =>
  value === 'foundation' || value === 'standard' || value === 'advanced' || value === 'mixed'
    ? value
    : undefined;

const normalizeRecord = (record: Partial<PracticeRecord>): PracticeRecord | null => {
  if (!record.examType || !record.section || !record.source) return null;

  const totalQuestions = Math.max(0, Math.round(Number(record.totalQuestions ?? 0)));
  const correctCount = Math.max(0, Math.min(totalQuestions, Math.round(Number(record.correctCount ?? 0))));
  const accuracy =
    typeof record.accuracy === 'number' && Number.isFinite(record.accuracy)
      ? clampAccuracy(record.accuracy)
      : totalQuestions > 0
        ? correctCount / totalQuestions
        : 0;

  return {
    id: record.id || `${record.examType}-${record.section}-${Date.now()}`,
    examType: record.examType,
    section: record.section,
    source: record.source,
    difficulty: normalizeDifficulty(record.difficulty),
    baselineAccuracy:
      typeof record.baselineAccuracy === 'number' && Number.isFinite(record.baselineAccuracy)
        ? clampAccuracy(record.baselineAccuracy)
        : undefined,
    totalQuestions,
    correctCount,
    accuracy,
    wrongQuestionIds: Array.isArray(record.wrongQuestionIds)
      ? record.wrongQuestionIds.map(String).filter(Boolean)
      : [],
    submittedAt: record.submittedAt || new Date().toISOString(),
    durationSeconds:
      typeof record.durationSeconds === 'number' && Number.isFinite(record.durationSeconds)
        ? Math.max(0, Math.round(record.durationSeconds))
        : undefined
  };
};

export const loadPracticeRecords = (): PracticeRecord[] => {
  if (typeof window === 'undefined') return [];

  try {
    const raw = window.localStorage.getItem(PRACTICE_RECORDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed
      .map(item => normalizeRecord(item))
      .filter((item): item is PracticeRecord => Boolean(item))
      .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime())
      .slice(0, MAX_STORED_RECORDS);
  } catch {
    return [];
  }
};

export const savePracticeRecords = (records: PracticeRecord[]) => {
  if (typeof window === 'undefined') return;

  const normalized = records
    .map(record => normalizeRecord(record))
    .filter((record): record is PracticeRecord => Boolean(record))
    .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime())
    .slice(0, MAX_STORED_RECORDS);

  window.localStorage.setItem(PRACTICE_RECORDS_KEY, JSON.stringify(normalized));
};

export const addPracticeRecord = (record: Omit<PracticeRecord, 'id' | 'submittedAt'> & Partial<Pick<PracticeRecord, 'id' | 'submittedAt'>>) => {
  const normalized = normalizeRecord({
    ...record,
    id: record.id || `${record.examType}-${record.section}-${Date.now()}`,
    submittedAt: record.submittedAt || new Date().toISOString()
  });

  if (!normalized) return null;

  savePracticeRecords([normalized, ...loadPracticeRecords()]);
  return normalized;
};

export const getRecentPracticeRecords = (
  examType?: ExamModeId,
  limit = 10,
  section?: PracticeSection
) =>
  loadPracticeRecords()
    .filter(record => (!examType || record.examType === examType) && (!section || record.section === section))
    .slice(0, limit);
