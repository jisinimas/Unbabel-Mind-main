import assert from 'node:assert/strict';
import {
  cleanWritingMeta,
  countEnglishWords,
  detectWritingTask,
  enforceCompositionConstraints,
  isWordCountAcceptable
} from '../src/utils/aiContentGuard.mjs';
import { parseAiJson } from '../src/utils/parseAiJson.mjs';

const bannedOutputPatterns = [
  /^title\s*[:：]/im,
  /^word count\s*[:：]/im,
  /^study action\s*[:：]/im,
  /^english version\s*[:：]/im,
  /^sure[!,\s]/im,
  /^here'?s/im,
  /latest official/i
];

const assertCleanComposition = (text, task, label) => {
  const words = countEnglishWords(text);
  assert.ok(isWordCountAcceptable(words, task), `${label}: expected word count in range, got ${words}`);
  for (const pattern of bannedOutputPatterns) {
    assert.equal(pattern.test(text), false, `${label}: contains banned output pattern ${pattern}`);
  }
};

const latestCetRequest = '生成一个今年最新的四级英语考试作文范文，要求120-180个字';
const latestCetTask = detectWritingTask(latestCetRequest);
assert.equal(latestCetTask.isGeneration, true, 'CET request should be detected as writing generation');
assert.equal(latestCetTask.minWords, 120, 'Chinese 个字 range should be interpreted as English words');
assert.equal(latestCetTask.maxWords, 180, 'Chinese 个字 range should preserve upper bound');
assert.equal(latestCetTask.asksLatest, true, 'latest/current request should be detected');

const shortBadOutput = `Sure! Here's a recent CET-4 essay sample (120-180 words):

Title: The Importance of Environmental Protection
Environmental protection is crucial for our future. We should reduce waste, use public transport, and conserve energy. Governments must enforce laws and educate people. By working together, we can create a better world.

Study action: Practice writing essays with clear thesis and supporting points.`;

const cleanedShort = cleanWritingMeta(shortBadOutput);
assert.equal(/Title|Study action|Sure/i.test(cleanedShort), false, 'cleanWritingMeta should remove assistant meta lines');

const enforcedCet = enforceCompositionConstraints(shortBadOutput, latestCetTask, latestCetRequest, 'zh').text;
assertCleanComposition(enforcedCet, latestCetTask, 'CET 120-180 request');

const graduationRequest = '英语有关毕业主题的作文范文，要求120-180个字';
const graduationTask = detectWritingTask(graduationRequest);
const graduationTooShort =
  'With graduation approaching, I feel a mix of emotions. It is a time to reflect on the past and look forward to the future.';
const enforcedGraduation = enforceCompositionConstraints(
  graduationTooShort,
  graduationTask,
  graduationRequest,
  'zh'
).text;
assertCleanComposition(enforcedGraduation, graduationTask, 'Graduation 120-180 request');
assert.match(enforcedGraduation, /Graduation|graduates|campus|future/i, 'Graduation fallback should stay on topic');

const longRequest = 'Write an essay about technology in 80-100 words.';
const longTask = detectWritingTask(longRequest);
const longOutput = Array.from({ length: 18 }, () =>
  'Technology helps students learn efficiently, but they should use it wisely and avoid distraction.'
).join(' ');
const enforcedLong = enforceCompositionConstraints(longOutput, longTask, longRequest, 'en').text;
assertCleanComposition(enforcedLong, longTask, 'Technology 80-100 trim request');

const nonWritingTask = detectWritingTask('四级阅读长难句怎么分析？');
assert.equal(nonWritingTask.isGeneration, false, 'Non-writing learning question should not be treated as composition');

const assertJsonTitle = (raw, expected, label) => {
  const parsed = parseAiJson(raw);
  assert.equal(parsed.title, expected, label);
};

assertJsonTitle(
  'Here is JSON:\\n{"title":"AI drill","questions":[{"id":"q1","stem":"A"}]}\\nDone.',
  'AI drill',
  'parse JSON wrapped by assistant text'
);
assertJsonTitle('```json\n{"title":"AI drill","questions":[],}\n```', 'AI drill', 'parse fenced JSON with trailing comma');
assertJsonTitle('{title："AI drill"， questions：[]}', 'AI drill', 'parse Chinese punctuation and unquoted keys');
assertJsonTitle('{"title" "AI drill","questions":[]}', 'AI drill', 'repair missing colon after property name');
assertJsonTitle('{"title":"AI drill" "questions":[]}', 'AI drill', 'repair missing comma after property value');

console.log(
  JSON.stringify(
    {
      ok: true,
      checks: [
        'detect Chinese word range as English words',
        'remove assistant meta labels',
        'expand short composition into requested range',
        'trim long composition into requested range',
        'avoid misclassifying non-writing questions',
        'repair common AI JSON formatting errors'
      ]
    },
    null,
    2
  )
);
