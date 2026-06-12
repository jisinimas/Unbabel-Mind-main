const excerptStopWords = new Set([
  'that',
  'this',
  'with',
  'from',
  'they',
  'their',
  'have',
  'been',
  'were',
  'which',
  'would',
  'could',
  'about',
  'there',
  'these',
  'those',
  'into',
  'than',
  'then',
  'when',
  'what',
  'your',
  'will',
  'also',
  'more',
  'most',
  'some',
  'such',
  'only',
  'other',
  'because',
  'through',
  'after',
  'before',
  'between',
  'should',
  'while',
  'where',
  'being',
  'under',
  'over'
]);

const getExcerptAroundIndex = (passageText: string, index: number, radius = 420) => {
  const start = Math.max(0, index - radius);
  const end = Math.min(passageText.length, index + radius);
  const prefix = start > 0 ? '…' : '';
  const suffix = end < passageText.length ? '…' : '';
  return `${prefix}${passageText.slice(start, end).trim()}${suffix}`;
};

/**
 * 根据题干与正确答案，从篇章正文中截取最相关的证据片段。
 */
export const getRelevantPassageExcerpt = (
  passageText: string,
  questionText: string,
  correctAnswer: string
) => {
  const searchableAnswer = correctAnswer.trim();
  if (/^[A-H]$|^TRUE$|^FALSE$|^YES$|^NO$|^NOT GIVEN$/i.test(searchableAnswer) === false) {
    const answerIndex = passageText.toLowerCase().indexOf(searchableAnswer.toLowerCase());
    if (answerIndex >= 0) return getExcerptAroundIndex(passageText, answerIndex);
  }

  const terms =
    `${questionText} ${correctAnswer}`
      .match(/[A-Za-z][A-Za-z'-]{3,}/g)
      ?.map(term => term.toLowerCase())
      .filter(term => !excerptStopWords.has(term))
      .sort((a, b) => b.length - a.length) ?? [];

  for (const term of terms.slice(0, 8)) {
    const termIndex = passageText.toLowerCase().indexOf(term);
    if (termIndex >= 0) return getExcerptAroundIndex(passageText, termIndex);
  }

  return passageText.slice(0, 900);
};
