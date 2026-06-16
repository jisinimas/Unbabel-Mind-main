/**
 * Remove Markdown code fences commonly returned by LLMs.
 */
export const stripCodeFences = value =>
  String(value ?? '')
    .trim()
    .replace(/^```(?:json)?/i, '')
    .replace(/```$/i, '')
    .trim();

const extractFirstBalancedJson = value => {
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

const normalizeJsonPunctuation = value => {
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

    normalized += char === '：' ? ':' : char === '，' ? ',' : char;
  }

  return normalized;
};

const removeTrailingCommas = value => {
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

    if (char === ',' && /^\s*[}\]]/.test(value.slice(index + 1))) continue;
    normalized += char;
  }

  return normalized;
};

const escapeStringLineBreaks = value => {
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
      } else if (char !== '\r') {
        normalized += char;
      }
      continue;
    }

    normalized += char;
    if (char === '"') inString = true;
  }

  return normalized;
};

const escapeLooseStringQuotes = value => {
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
        const nextNonSpace = value.slice(index + 1).match(/\S/)?.[0] ?? '';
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

const findClosingQuote = (value, start) => {
  let escaped = false;
  for (let index = start + 1; index < value.length; index += 1) {
    const char = value[index];
    if (escaped) {
      escaped = false;
    } else if (char === '\\') {
      escaped = true;
    } else if (char === '"') {
      return index;
    }
  }
  return -1;
};

const looksLikeObjectKeyAt = (value, index) => {
  if (value[index] !== '"') return false;
  const close = findClosingQuote(value, index);
  if (close < 0) return false;
  return value.slice(close + 1).trimStart().startsWith(':');
};

const insertMissingCommasBetweenProperties = value => {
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

    if (char === '"' && looksLikeObjectKeyAt(value, index)) {
      const previous = normalized.trimEnd().slice(-1);
      if (previous && !['{', '[', ',', ':'].includes(previous)) {
        normalized = `${normalized.trimEnd()},`;
      }
      normalized += char;
      inString = true;
      continue;
    }

    normalized += char;
    if (char === '"') inString = true;
  }

  return normalized;
};

const repairJsonLikeText = value => {
  const keyRepaired = normalizeJsonPunctuation(value)
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/'([^'\\]*(?:\\.[^'\\]*)*)'/g, (_, content) => `"${content.replace(/"/g, '\\"')}"`)
    .replace(/([{,]\s*)([A-Za-z_$][A-Za-z0-9_$-]*)(\s*:)/g, '$1"$2"$3')
    .replace(/([{,]\s*"[^"]+")\s+(?=["{\[\d\-tfn])/g, '$1:');

  return removeTrailingCommas(
    escapeStringLineBreaks(
      escapeLooseStringQuotes(insertMissingCommasBetweenProperties(keyRepaired))
    )
  );
};

const parseWithRepairs = value => {
  const candidates = [
    value,
    normalizeJsonPunctuation(value),
    escapeLooseStringQuotes(normalizeJsonPunctuation(value)),
    repairJsonLikeText(value)
  ];

  let lastError;
  for (const candidate of candidates) {
    try {
      return JSON.parse(candidate);
    } catch (error) {
      lastError = error;
    }
  }

  throw lastError instanceof Error ? lastError : new Error('Invalid AI JSON');
};

/**
 * Parse LLM JSON output while tolerating common wrappers and minor JSON-like mistakes.
 */
export const parseAiJson = value => {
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
