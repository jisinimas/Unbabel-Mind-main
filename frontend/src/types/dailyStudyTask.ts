import type { ExamModeId } from '@/types/learning';
import type { QuestionBankItem } from '@/types/questionBank';

export type PathItemKind = 'sprint' | 'phase' | 'blueprint';

/** 用户点击的学习路径步骤 */
export interface SelectedPathItem {
  id: string;
  kind: PathItemKind;
  title: string;
  goal: string;
  keywords: string[];
}

export interface DailyTaskRecommendationEntry {
  bankItemId: string;
  priority: 'high' | 'medium' | 'low';
  reason: string;
  item: QuestionBankItem;
}

/** 当日题库推荐结果 */
export interface DailyTaskRecommendation {
  minutesBudget: number;
  totalQuestions: number;
  totalMinutes: number;
  rationale: string;
  items: DailyTaskRecommendationEntry[];
  generatedBy: 'ai' | 'local';
}

/** 每日路径打卡记录 */
export interface DailyTaskCompletion {
  id: string;
  date: string;
  examType: ExamModeId;
  pathItemId: string;
  completedAt: string;
  completedItemIds: string[];
  minutesUsed: number;
}

export const DAILY_MINUTE_OPTIONS = [15, 25, 35, 45, 60] as const;
