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

const removeTrailingCommas = (value: string) => {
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

    if (char === ',') {
      const rest = value.slice(index + 1);
      if (/^\s*[}\]]/.test(rest)) continue;
    }

    normalized += char;
  }

  return normalized;
};

const escapeStringLineBreaks = (value: string) => {
  let normalized = '';
  let inString = false;
  let escaped = false;

  for (let index = 0; index < value.length; index += 1) {
    const char = value[index];

    if (inString) {
      if (escaped) {
        normalized += char;
        escaped = false;
      } else if (char === '\\') {
        normalized += char;
        escaped = true;
      } else if (char === '"') {
        normalized += char;
        inString = false;
      } else if (char === '\n') {
        normalized += '\\n';
      } else if (char === '\r') {
        normalized += '';
      } else {
        normalized += char;
      }
      continue;
    }

    normalized += char;
    if (char === '"') inString = true;
  }

  return normalized;
};

const escapeLooseStringQuotes = (value: string) => {
  let normalized = '';
  let inString = false;
  let escaped = false;

  for (let index = 0; index < value.length; index += 1) {
    const char = value[index];

    if (inString) {
      if (escaped) {
        normalized += char;
        escaped = false;
        continue;
      }

      if (char === '\\') {
        normalized += char;
        escaped = true;
        continue;
      }

      if (char === '"') {
        const rest = value.slice(index + 1);
        const nextNonSpace = rest.match(/\S/)?.[0] ?? '';
        if (nextNonSpace && ![',', '}', ']', ':'].includes(nextNonSpace)) {
          normalized += '\\"';
          continue;
        }

        normalized += char;
        inString = false;
        continue;
      }

      normalized += char;
      continue;
    }

    normalized += char;
    if (char === '"') {
      inString = true;
      escaped = false;
    }
  }

  return normalized;
};

const repairJsonLikeText = (value: string) =>
  removeTrailingCommas(
    escapeStringLineBreaks(
      escapeLooseStringQuotes(normalizeJsonPunctuation(value))
        .replace(/[“”]/g, '"')
        .replace(/[‘’]/g, "'")
        .replace(/'([^'\\]*(?:\\.[^'\\]*)*)'/g, (_, content: string) => `"${content.replace(/"/g, '\\"')}"`)
        .replace(/([{,]\s*)([A-Za-z_$][A-Za-z0-9_$-]*)(\s*:)/g, '$1"$2"$3')
        .replace(/([{,]\s*"[^"]+")\s+(?=["{\[\d\-tfn])/g, '$1:')
    )
  );

const parseWithRepairs = <T>(value: string): T => {
  const candidates = [
    value,
    normalizeJsonPunctuation(value),
    escapeLooseStringQuotes(normalizeJsonPunctuation(value)),
    repairJsonLikeText(value)
  ];

  let lastError: unknown;
  for (const candidate of candidates) {
    try {
      return JSON.parse(candidate) as T;
    } catch (error) {
      lastError = error;
    }
  }

  throw lastError instanceof Error ? lastError : new Error('Invalid AI JSON');
};

/**
 * 从 LLM 文本中解析 JSON，容忍前后夹杂说明文字。
 */
export const parseAiJson = <T = unknown>(value: string): T => {
  const stripped = stripCodeFences(value);
  try {
    return parseWithRepairs(stripped);
  } catch (initialError) {
    const balancedJson = extractFirstBalancedJson(stripped);
    if (!balancedJson) {
      throw initialError instanceof Error ? initialError : new Error('Invalid AI JSON');
    }

    try {
      return parseWithRepairs(balancedJson);
    } catch {
      throw initialError instanceof Error ? initialError : new Error('Invalid AI JSON');
    }
  }
};
