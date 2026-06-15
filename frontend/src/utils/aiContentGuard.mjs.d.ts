export type WritingTask = {
  isGeneration: boolean;
  targetWords: number | null;
  minWords: number | null;
  maxWords: number | null;
  asksLatest: boolean;
};

export function clampWordCount(value: number): number;
export function detectWritingTask(question: string): WritingTask;
export function normalizeBlock(value: string): string;
export function cleanWritingMeta(value: string): string;
export function countEnglishWords(value: string): number;
export function isWordCountAcceptable(actual: number, writingTask: WritingTask): boolean;
export function describeWordTarget(writingTask: WritingTask): string;
export function describeLengthFix(actualWords: number, writingTask: WritingTask): string;
export function getAssistantMaxTokens(writingTask: WritingTask): number;
export function enforceCompositionConstraints(
  rawValue: string,
  writingTask: WritingTask,
  request: string,
  language?: 'zh' | 'en'
): {
  text: string;
  wasAdjusted: boolean;
  reason: string;
};
