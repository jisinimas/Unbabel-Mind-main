const BANNED_META_LINE =
  /^(title|word count|words|english version|english|study action|english learning focus|learning focus|sample essay|essay sample|recent cet|latest cet|字数|词数|标题|英文版|学习建议|范文|作文)\s*[:：]/i;

const INTRO_LINE =
  /^(yes|sure|certainly|of course|here'?s|here is|this question is related|below is|下面|以下|当然|好的)[\s!！,，:：]/i;

const CLOSING_LINE =
  /^(let me know|if you need|hope this helps|would you like|feel free to ask|如需|如果你还需要|希望这能|你还可以继续问)/i;

const ESSAY_SENTENCE_BANKS = {
  graduation: [
    'Graduation is not only the end of a period of study but also the beginning of a new stage of growth.',
    'When students look back on campus life, they often remember the teachers who guided them and the classmates who supported them.',
    'The lessons learned in school are not limited to textbooks, because cooperation, responsibility, and perseverance are equally valuable.',
    'Facing the future, graduates may feel uncertain, yet this uncertainty can encourage them to plan carefully and act bravely.',
    'They should keep learning, stay open to new ideas, and use their knowledge to solve real problems.',
    'In this way, graduation becomes a meaningful bridge between past effort and future possibility.',
    'If graduates remain grateful and determined, they will be able to turn their dreams into steady progress.'
  ],
  environment: [
    'Environmental protection has become an important responsibility for both individuals and society.',
    'Although modern life is convenient, it also creates waste, pollution, and pressure on natural resources.',
    'Students can start with small actions, such as saving electricity, reducing plastic use, and choosing public transport when possible.',
    'Schools and communities should also encourage people to develop greener habits through education and practical activities.',
    'Protecting the environment does not require dramatic changes at once; it requires consistent choices in daily life.',
    'When more people take these steps, a cleaner and healthier future will become more realistic.',
    'Therefore, environmental awareness should be turned into action instead of remaining only a slogan.'
  ],
  technology: [
    'Technology plays an increasingly important role in students\' daily learning and communication.',
    'Online courses, digital libraries, and learning apps make knowledge easier to reach than before.',
    'However, convenience does not mean that students can rely on technology without thinking independently.',
    'They need to choose reliable information, manage screen time, and use digital tools to support clear goals.',
    'For example, reviewing recorded lessons can help students understand difficult points, while online discussions can broaden their views.',
    'If technology is used wisely, it can improve efficiency and create more chances for personal growth.',
    'The key is to make technology a helpful assistant rather than a distraction.'
  ],
  study: [
    'A good learning habit can make exam preparation more efficient and less stressful.',
    'Students should set clear goals, divide large tasks into smaller steps, and review mistakes regularly.',
    'Instead of studying only before an exam, they need to build a stable routine and keep improving every week.',
    'Reading carefully, expanding vocabulary, and writing short summaries are useful ways to strengthen English ability.',
    'When students meet difficulties, they should analyze the reason rather than simply repeat the same exercise.',
    'With patience and a practical plan, progress will become more visible over time.',
    'Therefore, successful learning depends on both effort and method.'
  ],
  general: [
    'This topic is closely connected with the way young people study, think, and prepare for the future.',
    'In daily life, many students face pressure, but they can still make progress by setting practical goals.',
    'A clear plan helps them use time wisely and avoid being distracted by unimportant things.',
    'At the same time, communication with teachers and classmates can provide useful advice and encouragement.',
    'The most important point is to turn ideas into steady action rather than wait for perfect conditions.',
    'When students keep reflecting on their experience, they will understand their strengths and weaknesses better.',
    'As a result, they can become more confident, responsible, and prepared for new challenges.'
  ]
};

export const clampWordCount = value => Math.max(30, Math.min(600, Math.round(value)));

export const detectWritingTask = question => {
  const normalized = question.toLowerCase();
  const isGeneration =
    /(作文|短文|文章|写一篇|生成一篇|写个|写一段|essay|composition|article|write|draft|generate)/i.test(question) &&
    /(作文|短文|文章|essay|composition|article|graduation|毕业|topic|writing|write|draft|generate)/i.test(question);
  const rangeMatch =
    normalized.match(/(\d{2,4})\s*(?:-|–|—|~|～|至|到|－)\s*(\d{2,4})\s*(?:words?|词|字|个字)?/i) ??
    normalized.match(/(?:from\s*)?(\d{2,4})\s+to\s+(\d{2,4})\s*(?:words?)?/i);
  const countPatterns = [
    /(?:around|about|approximately|approx\.?)\s*(\d{2,4})\s*(?:words?|词|字)?/i,
    /(\d{2,4})\s*(?:words?|词|字|词左右|字左右|左右)/i
  ];
  let minWords = null;
  let maxWords = null;
  let targetWords = null;

  if (rangeMatch) {
    const first = Number(rangeMatch[1]);
    const second = Number(rangeMatch[2]);
    if (Number.isFinite(first) && Number.isFinite(second)) {
      minWords = clampWordCount(Math.min(first, second));
      maxWords = clampWordCount(Math.max(first, second));
      targetWords = clampWordCount((minWords + maxWords) / 2);
    }
  } else {
    const matchedCount = countPatterns
      .map(pattern => normalized.match(pattern)?.[1])
      .find(Boolean);
    const singleTarget = matchedCount ? Number(matchedCount) : null;
    if (singleTarget && Number.isFinite(singleTarget)) {
      targetWords = clampWordCount(singleTarget);
      const tolerance = Math.max(12, Math.round(targetWords * 0.15));
      minWords = clampWordCount(targetWords - tolerance);
      maxWords = clampWordCount(targetWords + tolerance);
    }
  }

  return {
    isGeneration,
    targetWords,
    minWords,
    maxWords,
    asksLatest: /(今年最新|最新|recent|latest|current|2026)/i.test(question)
  };
};

export const normalizeBlock = value =>
  value
    .replace(/[“”"]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

const removeDuplicateBlocks = value => {
  const seen = new Set();
  return value
    .split(/\n{2,}/)
    .map(block => block.trim())
    .filter(block => {
      if (!block) return false;
      const normalized = normalizeBlock(block);
      if (seen.has(normalized)) return false;
      seen.add(normalized);
      return true;
    })
    .join('\n\n');
};

export const cleanWritingMeta = value => {
  const cleaned = value
    .replace(/\*\*/g, '')
    .replace(/[#`>|]/g, '')
    .split('\n')
    .filter(line => {
      const trimmed = line.trim().replace(/^[-*]\s*/, '');
      if (!trimmed) return true;
      if (/^#{1,6}\s*/.test(trimmed)) return false;
      if (INTRO_LINE.test(trimmed)) return false;
      if (/^(yes,?\s*)?this is related to english learning/i.test(trimmed)) return false;
      if (BANNED_META_LINE.test(trimmed)) return false;
      if (/^(\*\*)?(title|word count|study action|learning focus)/i.test(trimmed)) return false;
      if (CLOSING_LINE.test(trimmed)) return false;
      return true;
    })
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return removeDuplicateBlocks(cleaned);
};

export const countEnglishWords = value => {
  const words = value.match(/[A-Za-z]+(?:[-'][A-Za-z]+)*/g);
  return words?.length ?? 0;
};

export const isWordCountAcceptable = (actual, writingTask) => {
  if (writingTask.minWords && writingTask.maxWords) {
    return actual >= writingTask.minWords && actual <= writingTask.maxWords;
  }
  if (!writingTask.targetWords) return true;
  const tolerance = Math.max(12, Math.round(writingTask.targetWords * 0.15));
  return Math.abs(actual - writingTask.targetWords) <= tolerance;
};

export const describeWordTarget = writingTask => {
  if (writingTask.minWords && writingTask.maxWords) return `${writingTask.minWords}-${writingTask.maxWords}`;
  return writingTask.targetWords ? `about ${writingTask.targetWords}` : 'the requested number of';
};

export const describeLengthFix = (actualWords, writingTask) => {
  const wordTarget = describeWordTarget(writingTask);
  if (writingTask.minWords && actualWords < writingTask.minWords) {
    return [
      `The current draft has only ${actualWords} English words, below the required ${wordTarget}.`,
      `Expand it to ${wordTarget} English words by adding concrete reasons, examples, and transitions.`
    ].join(' ');
  }
  if (writingTask.maxWords && actualWords > writingTask.maxWords) {
    return [
      `The current draft has ${actualWords} English words, above the required ${wordTarget}.`,
      `Shorten it to ${wordTarget} English words while keeping the main idea clear.`
    ].join(' ');
  }
  return `Rewrite it to ${wordTarget} English words.`;
};

export const getAssistantMaxTokens = writingTask => {
  const wordLimit = writingTask.maxWords ?? writingTask.targetWords;
  if (!wordLimit) return 640;
  return Math.max(900, Math.min(1600, Math.round(wordLimit * 4.2)));
};

const detectEssayTopic = request => {
  if (/毕业|graduation|graduate/i.test(request)) return 'graduation';
  if (/环境|环保|污染|environment|pollution|green/i.test(request)) return 'environment';
  if (/科技|技术|网络|technology|internet|online|digital/i.test(request)) return 'technology';
  if (/学习|备考|考试|study|exam|learning/i.test(request)) return 'study';
  return 'general';
};

const splitSentences = value =>
  value
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?])\s+/)
    .map(sentence => sentence.trim())
    .filter(Boolean);

const joinSentencesWithinLimit = (sentences, maxWords) => {
  const accepted = [];
  for (const sentence of sentences) {
    const candidate = [...accepted, sentence].join(' ');
    if (countEnglishWords(candidate) > maxWords) break;
    accepted.push(sentence);
  }
  return accepted.join(' ');
};

const trimToMaxWords = (value, maxWords) => {
  if (!maxWords || countEnglishWords(value) <= maxWords) return value.trim();
  const sentenceTrimmed = joinSentencesWithinLimit(splitSentences(value), maxWords);
  if (sentenceTrimmed && countEnglishWords(sentenceTrimmed) > 0) return sentenceTrimmed.trim();

  const words = value.match(/[A-Za-z]+(?:[-'][A-Za-z]+)*|[^A-Za-z\s]+/g) ?? [];
  let englishCount = 0;
  const kept = [];
  for (const token of words) {
    if (/^[A-Za-z]/.test(token)) englishCount += 1;
    if (englishCount > maxWords) break;
    kept.push(token);
  }
  return kept.join(' ').replace(/\s+([,.!?;:])/g, '$1').trim();
};

const expandToMinWords = (value, minWords, maxWords, request) => {
  if (!minWords || countEnglishWords(value) >= minWords) return value.trim();
  const topic = detectEssayTopic(request);
  const bank = ESSAY_SENTENCE_BANKS[topic] ?? ESSAY_SENTENCE_BANKS.general;
  const existing = value.trim();
  const sentences = existing ? splitSentences(existing) : [];

  for (const sentence of bank) {
    const next = [...sentences, sentence].join(' ');
    if (maxWords && countEnglishWords(next) > maxWords) continue;
    if (!sentences.some(item => normalizeBlock(item) === normalizeBlock(sentence))) {
      sentences.push(sentence);
    }
    if (countEnglishWords(sentences.join(' ')) >= minWords) break;
  }

  return sentences.join(' ').trim();
};

const buildFallbackComposition = (request, writingTask) => {
  const topic = detectEssayTopic(request);
  const bank = ESSAY_SENTENCE_BANKS[topic] ?? ESSAY_SENTENCE_BANKS.general;
  const minWords = writingTask.minWords ?? Math.max(80, (writingTask.targetWords ?? 120) - 15);
  const maxWords = writingTask.maxWords ?? Math.max(minWords + 20, (writingTask.targetWords ?? minWords) + 15);
  return expandToMinWords('', minWords, maxWords, request) || trimToMaxWords(bank.join(' '), maxWords);
};

export const enforceCompositionConstraints = (rawValue, writingTask, request, language = 'zh') => {
  if (!writingTask?.isGeneration) {
    return { text: rawValue.trim(), wasAdjusted: false, reason: 'not-writing' };
  }

  const minWords = writingTask.minWords;
  const maxWords = writingTask.maxWords;
  let text = cleanWritingMeta(rawValue);
  let wasAdjusted = text !== rawValue.trim();
  let reason = wasAdjusted ? 'cleaned-meta' : 'ok';

  if (!text || countEnglishWords(text) === 0) {
    text = buildFallbackComposition(request, writingTask);
    wasAdjusted = true;
    reason = 'fallback-empty';
  }

  if (maxWords && countEnglishWords(text) > maxWords) {
    text = trimToMaxWords(text, maxWords);
    wasAdjusted = true;
    reason = 'trimmed';
  }

  if (minWords && countEnglishWords(text) < minWords) {
    text = expandToMinWords(text, minWords, maxWords, request);
    wasAdjusted = true;
    reason = 'expanded';
  }

  if (maxWords && countEnglishWords(text) > maxWords) {
    text = trimToMaxWords(text, maxWords);
    wasAdjusted = true;
    reason = 'trimmed-after-expand';
  }

  if ((minWords || maxWords) && !isWordCountAcceptable(countEnglishWords(text), writingTask)) {
    const fallback = buildFallbackComposition(request, writingTask);
    text = maxWords ? trimToMaxWords(fallback, maxWords) : fallback;
    wasAdjusted = true;
    reason = `fallback-${language}`;
  }

  return {
    text: text.trim(),
    wasAdjusted,
    reason
  };
};
