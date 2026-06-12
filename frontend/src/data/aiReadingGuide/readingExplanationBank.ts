import passageKnowledgeRaw from './passage-knowledge.json';
import type {
  ReadingPassageKnowledgeFile,
  ReadingQuestionExplanation,
  ReadingQuestionExplanationBank
} from '@/types/aiReadingGuide';

export const passageKnowledgeFile = passageKnowledgeRaw as unknown as ReadingPassageKnowledgeFile;

/**
 * Cambridge IELTS 5 Test 1 Reading 标准单题解析库（离线预制，提交后直接展示）。
 */
export const questionExplanationBank: ReadingQuestionExplanationBank = {
  '1': {
    passageNumber: 1,
    questionType: 'multi',
    correctAnswer: 'D',
    evidenceQuote: 'illustrated their many meanings with quotations drawn from English writing ... to his own time',
    explanation:
      'D正确：Johnson 用从伊丽莎白时代到当代的引文说明词义，说明词典主要依据当时及近现代文本，而非只收古词。',
    locatorKeywords: ['contemporary', 'quotations', 'his own time'],
    strategy: '三选题先排除含 all/only/never 的绝对表述'
  },
  '2': {
    passageNumber: 1,
    questionType: 'multi',
    correctAnswer: 'E',
    evidenceQuote: 'Working to a deadline, he had to draw on the best of all previous dictionaries',
    explanation: 'E正确：文中明确 working to a deadline，说明完稿有期限压力，符合“完成有时间限制”。',
    locatorKeywords: ['deadline', 'contract', 'instalments'],
    strategy: '题干含 time limit 时优先找 deadline/contract 同义表达'
  },
  '3': {
    passageNumber: 1,
    questionType: 'multi',
    correctAnswer: 'G',
    evidenceQuote: 'many different shades of meaning',
    explanation: 'G正确：Johnson 关注词义层次与细微差别，对应 took into account subtleties of meaning。',
    locatorKeywords: ['shades of meaning', 'subtleties'],
    strategy: 'subtleties 常同替 shades / nuances'
  },
  '4': {
    passageNumber: 1,
    questionType: 'fill-in-line',
    correctAnswer: 'copying clerks',
    evidenceQuote: 'the copying clerks would work standing up',
    explanation: '答案为 copying clerks：Johnson 租下阁楼后，抄写员在长桌旁站立抄写。',
    locatorKeywords: ['copying clerks', 'garret', 'standing up'],
    strategy: '摘要题按名词短语原词回填，注意复数'
  },
  '5': {
    passageNumber: 1,
    questionType: 'fill-in-line',
    correctAnswer: 'library',
    evidenceQuote: 'filling about eighty large notebooks (and without a library to hand)',
    explanation: '答案 library：他并无现成图书馆可用，只能在借书与笔记中完成编纂。',
    locatorKeywords: ['without a library', 'notebooks'],
    strategy: '括号补充信息常为解题关键'
  },
  '6': {
    passageNumber: 1,
    questionType: 'fill-in-line',
    correctAnswer: 'stability',
    evidenceQuote: 'conferred stability on the language of his country',
    explanation: 'Boswell 认为词典给英语带来 stability（稳定性），这是 Johnson 的核心成就。',
    locatorKeywords: ['stability', 'corner-stone', 'Standard English'],
    strategy: '人物评价句常出摘要填空'
  },
  '7': {
    passageNumber: 1,
    questionType: 'fill-in-line',
    correctAnswer: 'pension',
    evidenceQuote: 'King George III to offer him a pension',
    explanation: '国王因词典成就授予 pension（养老金），作为对其辛苦工作的回报。',
    locatorKeywords: ['pension', 'King George III'],
    strategy: '奖励类信息多出现在末段'
  },
  '8': {
    passageNumber: 1,
    questionType: 'tfng',
    correctAnswer: 'TRUE',
    evidenceQuote: 'rise of the English middle class, who were anxious to define and circumscribe',
    explanation: 'TRUE：中产阶级崛起并渴望界定词汇与社会领域，推动词典需求增加。',
    locatorKeywords: ['middle class', 'anxious', 'demand'],
    strategy: 'TRUE 题多为原文直接改写'
  },
  '9': {
    passageNumber: 1,
    questionType: 'tfng',
    correctAnswer: 'FALSE',
    evidenceQuote: 'as famous in his own time as in ours',
    explanation: 'FALSE：原文说他生前与后世同样著名，并非死后才更出名。',
    locatorKeywords: ['in his own time', 'as in ours'],
    strategy: '比较级/时间变化表述要逐字核对'
  },
  '10': {
    passageNumber: 1,
    questionType: 'tfng',
    correctAnswer: 'NOT GIVEN',
    evidenceQuote: '',
    explanation: 'NOT GIVEN：文中提到签约与写作，但未说明他“筹划多年”才动笔。',
    locatorKeywords: ['contract', '1764'],
    strategy: '无 several years planning 字样则倾向 NOT GIVEN'
  },
  '11': {
    passageNumber: 1,
    questionType: 'tfng',
    correctAnswer: 'FALSE',
    evidenceQuote: 'he did not need an academy to settle arguments about language',
    explanation: 'FALSE：Johnson 明确表示不需要学院，自己独立完成词典。',
    locatorKeywords: ['did not need an academy', 'single-handed'],
    strategy: '题干 academy 与原文直接矛盾即为 FALSE'
  },
  '12': {
    passageNumber: 1,
    questionType: 'tfng',
    correctAnswer: 'FALSE',
    evidenceQuote: 'He was to be paid £1,575 in instalments',
    explanation: 'FALSE：报酬分期支付，并非仅在完成后才收款。',
    locatorKeywords: ['instalments', 'paid'],
    strategy: 'only on completion 与 instalments 冲突'
  },
  '13': {
    passageNumber: 1,
    questionType: 'tfng',
    correctAnswer: 'TRUE',
    evidenceQuote: 'two of whom died whilst the Dictionary was still in preparation',
    explanation: 'TRUE：两名助手在词典筹备期间去世，并非全部活到出版。',
    locatorKeywords: ['died', 'assistants', 'preparation'],
    strategy: 'not all 对应部分助手未见到出版'
  },
  '14': {
    passageNumber: 2,
    questionType: 'single',
    correctAnswer: 'F',
    evidenceQuote: 'built-in animal aggression instinct ... genetic programming',
    explanation: 'F段提出基因编程/攻击本能的生物解释，对应 biological explanation。',
    locatorKeywords: ['genetic', 'aggression instinct', 'sociobiologist'],
    strategy: '段落匹配先扫段首主题词'
  },
  '15': {
    passageNumber: 2,
    questionType: 'single',
    correctAnswer: 'A',
    evidenceQuote: 'noble cause of education ... positive effect on the pupils\' ability to learn',
    explanation: 'A段说明实验以教育为名，测试惩罚是否促进学习，即 Milgram 给受试者的解释。',
    locatorKeywords: ['noble cause', 'education', 'positive effect'],
    strategy: '题干 explanation for experiment 多出现在开篇'
  },
  '16': {
    passageNumber: 2,
    questionType: 'single',
    correctAnswer: 'B',
    evidenceQuote: 'pupil was in reality an actor hired by Milgram',
    explanation: 'B段指出“学生”实为 Milgram 雇用的演员，揭示受试对象身份。',
    locatorKeywords: ['actor hired', 'simulate'],
    strategy: 'identity 题找 actor/simulate 等关键词'
  },
  '17': {
    passageNumber: 2,
    questionType: 'single',
    correctAnswer: 'D',
    evidenceQuote: 'asked them to predict the average percentage ... only four per cent would go up to 300 volts',
    explanation: 'D段是精神病学家对服从比例的预测，即 expected statistical outcome。',
    locatorKeywords: ['psychiatrists', 'predict', 'percentage'],
    strategy: 'expected outcome 对应 predict/consensus'
  },
  '18': {
    passageNumber: 2,
    questionType: 'single',
    correctAnswer: 'I',
    evidenceQuote: 'problem of modern sociobiology - to discover the degree to which hard-wired genetic programming dictates',
    explanation: 'I段总结社会生物学要弄清基因编程在多大程度上决定行为，即 general aim。',
    locatorKeywords: ['sociobiology', 'biological basis', 'behaviour'],
    strategy: 'general aim 多在末段抽象概括'
  },
  '19': {
    passageNumber: 2,
    questionType: 'single',
    correctAnswer: 'C',
    evidenceQuote: 'Milgram calmly explained ... You have no other choice. You must go on.',
    explanation: 'C段写 Milgram 如何说服受试者无视哀求继续电击，即 persuasion 过程。',
    locatorKeywords: ['You must go on', 'ignore', 'carry on'],
    strategy: 'persuaded/continue 对应 must go on'
  },
  '20': {
    passageNumber: 2,
    questionType: 'single',
    correctAnswer: 'B',
    evidenceQuote: 'test whether or not punishing pupils for their mistakes would have a positive effect',
    explanation: 'B正确：他们被告知实验要验证惩罚错误是否有助于学习（punishment helps learning）。',
    locatorKeywords: ['punishing', 'positive effect', 'learn'],
    strategy: 'whether 后内容常在首段实验目的句'
  },
  '21': {
    passageNumber: 2,
    questionType: 'single',
    correctAnswer: 'D',
    evidenceQuote: 'administer whatever level of shock was called for as per the rule',
    explanation: 'D正确：须按规则施加相应电击强度，而非自行停止或随意调整。',
    locatorKeywords: ['as per the rule', 'administer'],
    strategy: 'instructed to 找命令句与 rule'
  },
  '22': {
    passageNumber: 2,
    questionType: 'single',
    correctAnswer: 'C',
    evidenceQuote: 'virtually all ... would refuse ... only four per cent ... 450 volts',
    explanation: 'C正确：专家大幅低估服从度，实际超60%加到450伏，说明他们低估了依从意愿。',
    locatorKeywords: ['underestimated', '60 per cent', 'refuse'],
    strategy: '对比预测与 actual results 段'
  },
  '23': {
    passageNumber: 2,
    questionType: 'tfng',
    correctAnswer: 'NOT GIVEN',
    evidenceQuote: '40 subjects from all walks of life',
    explanation: 'NOT GIVEN：只说明受试来自各行各业，未提是否心理学学生。',
    locatorKeywords: ['all walks of life', 'Yale'],
    strategy: '未出现 psychology students 则 NOT GIVEN'
  },
  '24': {
    passageNumber: 2,
    questionType: 'tfng',
    correctAnswer: 'TRUE',
    evidenceQuote: 'aggressive instinct evolved as an advantageous trait',
    explanation: 'TRUE：文称攻击本能可能是利于生存的优势特征，可被视作积极生存机制解释。',
    locatorKeywords: ['advantageous trait', 'survival'],
    strategy: 'positive survival mechanism 同替 advantageous trait'
  },
  '25': {
    passageNumber: 2,
    questionType: 'tfng',
    correctAnswer: 'FALSE',
    evidenceQuote: 'surrendering individual properties ... to the service of malevolent systems of authority',
    explanation: 'FALSE：社会学解释强调个人道德让位于机构权威，并非个人价值观更强。',
    locatorKeywords: ['surrendering', 'authority', 'malevolent'],
    strategy: 'more powerful than authority 与 surrendering 相反'
  },
  '26': {
    passageNumber: 2,
    questionType: 'tfng',
    correctAnswer: 'FALSE',
    evidenceQuote: 'the problem for biologists, psychologists and anthropologists is to sort out which ... is more plausible',
    explanation: 'FALSE：实验提出对立解释，问题仍未解决，不能说 solves the question。',
    locatorKeywords: ['problem', 'sort out', 'more plausible'],
    strategy: 'solves 与 still a problem 表述冲突'
  },
  '27': {
    passageNumber: 3,
    questionType: 'tfng',
    correctAnswer: 'YES',
    evidenceQuote: 'For many environmentalists, the world seems to be getting worse',
    explanation: 'YES：作者指出环保主义者对世界变糟有多重担忧，即悲观视角。',
    locatorKeywords: ['environmentalists', 'getting worse', 'hit-list'],
    strategy: 'YES 题锁定作者对某群体观点的描述'
  },
  '28': {
    passageNumber: 3,
    questionType: 'tfng',
    correctAnswer: 'NOT GIVEN',
    evidenceQuote: 'since the book The Limits to Growth was published in 1972',
    explanation: 'NOT GIVEN：1972是书名出版时间，未说资源数据仅从该年开始收集。',
    locatorKeywords: ['1972', 'Limits to Growth'],
    strategy: 'since 1972 ≠ data collected since 1972'
  },
  '29': {
    passageNumber: 3,
    questionType: 'tfng',
    correctAnswer: 'NO',
    evidenceQuote: 'Fewer people are starving',
    explanation: 'NO：作者称饥饿人口更少，与“近年增加”相反。',
    locatorKeywords: ['Fewer people are starving', 'more food'],
    strategy: '题干 increase 与 fewer starving 直接矛盾'
  },
  '30': {
    passageNumber: 3,
    questionType: 'tfng',
    correctAnswer: 'NOT GIVEN',
    evidenceQuote: 'although species are indeed becoming extinct',
    explanation: 'NOT GIVEN：提到物种灭绝比例，但未说新物种正在替代灭绝物种。',
    locatorKeywords: ['becoming extinct', '0.7%'],
    strategy: '未出现 replaced by new species 则 NOT GIVEN'
  },
  '31': {
    passageNumber: 3,
    questionType: 'tfng',
    correctAnswer: 'YES',
    evidenceQuote: 'transient - associated with the early phases of industrialisation',
    explanation: 'YES：作者承认部分污染与工业化早期阶段相关，即联系正确。',
    locatorKeywords: ['industrialisation', 'transient'],
    strategy: 'correctly linked 对应 associated with'
  },
  '32': {
    passageNumber: 3,
    questionType: 'tfng',
    correctAnswer: 'NO',
    evidenceQuote: 'best cured not by restricting economic growth, but by accelerating it',
    explanation: 'NO：作者反对靠放缓经济增长治污染，主张加速增长，与题干相反。',
    locatorKeywords: ['restricting', 'accelerating'],
    strategy: 'slow down growth 与 accelerating 构成 NO'
  },
  '33': {
    passageNumber: 3,
    questionType: 'single',
    correctAnswer: 'C',
    evidenceQuote: 'Scientific funding goes mainly to areas with many problems',
    explanation: 'C正确：作者担忧科研资助流向“问题多”的领域，即研究选题本身的倾斜。',
    locatorKeywords: ['funding', 'areas with many problems', 'lopsidedness'],
    strategy: 'paragraph 4 的 concern 即 funding allocation'
  },
  '34': {
    passageNumber: 3,
    questionType: 'single',
    correctAnswer: 'D',
    evidenceQuote: 'they sometimes overstate their arguments',
    explanation: 'D正确：引用 WWF 发布夸大森林损失，说明环保组织可能夸大主张。',
    locatorKeywords: ['overstate', 'World Wide Fund', 'Two thirds'],
    strategy: 'quote 例子通常说明前一句观点'
  },
  '35': {
    passageNumber: 3,
    questionType: 'single',
    correctAnswer: 'C',
    evidenceQuote: 'a green organisation ... is seen as altruistic',
    explanation: 'C正确：环保游说较少受质疑，而工商业游说易被视作自利，即受到批评程度不同。',
    locatorKeywords: ['lobby groups', 'self-interested', 'altruistic'],
    strategy: 'main point 找对比结构 more ... than'
  },
  '36': {
    passageNumber: 3,
    questionType: 'single',
    correctAnswer: 'B',
    evidenceQuote: 'People are clearly more curious about bad news ... provide what the public wants',
    explanation: 'B正确：媒体刊登受众更想看的坏消息，以满足读者期待。',
    locatorKeywords: ['bad news', 'public wants', 'curious'],
    strategy: 'intended to 对应 provide what the public wants'
  },
  '37': {
    passageNumber: 3,
    questionType: 'single',
    correctAnswer: 'B',
    evidenceQuote: 'all the rubbish ... will still take up only one-12,000th of the area',
    explanation: 'B正确：即使垃圾持续增长，占地比例仍极小，问题没有想象中严重。',
    locatorKeywords: ['one-12,000th', 'trash output'],
    strategy: 'waste problem 看比例数字而非直觉'
  },
  '38': {
    passageNumber: 3,
    questionType: 'single',
    correctAnswer: 'E',
    evidenceQuote: 'going to extend well into our future',
    explanation: 'E long-term：变暖将长期持续，是长期挑战而非短暂事件。',
    locatorKeywords: ['extend well into our future', 'long-term'],
    strategy: 'challenge 前常接时间尺度形容词'
  },
  '39': {
    passageNumber: 3,
    questionType: 'single',
    correctAnswer: 'D',
    evidenceQuote: 'if we want to make the best possible decisions for the future',
    explanation: 'D right：作者强调基于事实做最好决策，即以正确/理性方式应对。',
    locatorKeywords: ['best possible decisions', 'look at the facts'],
    strategy: 'deal with it in the ___ way 对应 rational/right decisions'
  },
  '40': {
    passageNumber: 3,
    questionType: 'single',
    correctAnswer: 'I',
    evidenceQuote: 'world\'s single, most pressing health problem: providing universal access to clean drinking water',
    explanation: 'I urgent：作者认为清洁饮水与卫生是更紧迫、更需资金投入的健康问题。',
    locatorKeywords: ['most pressing', 'clean drinking water', 'urgent'],
    strategy: 'more ___ health problem 找 most pressing 同替'
  }
};

/**
 * 按题号读取标准解析；无条目时返回 undefined。
 */
export const getQuestionExplanation = (questionNumber: number | string): ReadingQuestionExplanation | undefined =>
  questionExplanationBank[String(questionNumber)];

/**
 * 读取篇章知识库条目。
 */
export const getPassageKnowledge = (passageNumber: number) =>
  passageKnowledgeFile.passages.find(passage => passage.passageNumber === passageNumber);

/**
 * 为单题追问拼接篇章知识片段（控制 token）。
 */
export const getKnowledgeSnippetForQuestion = (passageNumber: number, questionNumber: number) => {
  const knowledge = getPassageKnowledge(passageNumber);
  if (!knowledge) return '';

  const locator = knowledge.locatorIndex.find(entry => entry.questionNumbers.includes(questionNumber));
  const typeTip = getQuestionExplanation(questionNumber)?.questionType
    ? knowledge.questionTypeTips[getQuestionExplanation(questionNumber)!.questionType]
    : '';

  return [
    `篇章：${knowledge.title}`,
    locator
      ? `定位线索：${locator.logic}；锚点：${locator.anchorPhrases.join(' / ')}`
      : '',
    typeTip ? `题型提示：${typeTip}` : '',
    knowledge.commonTraps.length > 0 ? `易错点：${knowledge.commonTraps.slice(0, 2).join('；')}` : ''
  ]
    .filter(Boolean)
    .join('\n');
};
