/**
 * 去除 LLM 返回中的 Markdown 代码围栏。
 */
export const stripCodeFences = (value: string) =>
  value
    .trim()
    .replace(/^```(?:json)?/i, '')
    .replace(/```$/i, '')
    .trim();

/**
 * 从 LLM 文本中解析 JSON，容忍前后夹杂说明文字。
 */
export const parseAiJson = <T = unknown>(value: string): T => {
  const stripped = stripCodeFences(value);
  try {
    return JSON.parse(stripped) as T;
  } catch {
    const match = stripped.match(/\{[\s\S]*\}/);
    if (!match) throw new Error('Invalid AI JSON');
    return JSON.parse(match[0]) as T;
  }
};
