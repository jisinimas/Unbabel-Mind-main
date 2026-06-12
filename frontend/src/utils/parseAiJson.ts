/**
 * 去除 LLM 返回中的 Markdown 代码围栏。
 */
export const stripCodeFences = (value: string) =>
  value
    .trim()
    .replace(/^```(?:json)?/i, '')
    .replace(/```$/i, '')
    .trim();

const extractFirstBalancedJson = (value: string) => {
  const start = value.search(/[\[{]/);
  if (start < 0) return '';

  const open = value[start];
  const close = open === '{' ? '}' : ']';
  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let index = start; index < value.length; index += 1) {
    const char = value[index];

    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (char === '\\') {
        escaped = true;
      } else if (char === '"') {
        inString = false;
      }
      continue;
    }

    if (char === '"') {
      inString = true;
      continue;
    }

    if (char === open) depth += 1;
    if (char === close) depth -= 1;

    if (depth === 0) {
      return value.slice(start, index + 1);
    }
  }

  return '';
};

const normalizeJsonPunctuation = (value: string) => {
  let normalized = '';
  let inString = false;
  let escaped = false;

  for (let index = 0; index < value.length; index += 1) {
    const char = value[index];

    if (inString) {
      normalized += char;
      if (escaped) {
        escaped = false;
      } else if (char === '\\') {
        escaped = true;
      } else if (char === '"') {
        inString = false;
      }
      continue;
    }

    if (char === '"') {
      inString = true;
      normalized += char;
      continue;
    }

    if (char === '：') {
      normalized += ':';
    } else if (char === '，') {
      normalized += ',';
    } else {
      normalized += char;
    }
  }

  return normalized;
};

/**
 * 从 LLM 文本中解析 JSON，容忍前后夹杂说明文字。
 */
export const parseAiJson = <T = unknown>(value: string): T => {
  const stripped = stripCodeFences(value);
  try {
    return JSON.parse(stripped) as T;
  } catch (initialError) {
    const balancedJson = extractFirstBalancedJson(stripped);
    if (!balancedJson) throw new Error('Invalid AI JSON');

    try {
      return JSON.parse(balancedJson) as T;
    } catch (balancedError) {
      try {
        return JSON.parse(normalizeJsonPunctuation(balancedJson)) as T;
      } catch {
        throw balancedError;
      }
    }
  }
};
