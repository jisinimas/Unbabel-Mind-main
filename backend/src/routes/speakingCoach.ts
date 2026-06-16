import crypto from 'crypto';
import { Router } from 'express';
import WebSocket from 'ws';
import { authenticateToken, type AuthRequest } from '../middleware/auth';

type CharacterRoleId = 'ielts-examiner' | 'toefl-speaking-coach' | 'campus-roleplay';
type SpeakingCoachMode = 'ielts' | 'toefl';

type CharacterConfig = {
  appId: string;
  apiKey: string;
  apiSecret: string;
  baseUrl: string;
  wsBaseUrl: string;
  timeoutMs: number;
};

type CharacterSession = {
  id: string;
  userId: number;
  mode: SpeakingCoachMode;
  roleId: CharacterRoleId;
  playerId: string;
  agentId: string;
  chatId: string;
  createdAt: number;
};

type CharacterResponse<T> = {
  code?: number;
  success?: boolean;
  message?: string;
  description?: string;
  data?: T;
  sid?: string;
};

type CharacterRoleConfig = {
  id: CharacterRoleId;
  mode: SpeakingCoachMode | 'both';
  agentName: string;
  agentHobby: string;
  agentIdentity: string;
  agentPersonalityDesc: string;
  mission: string;
  conversationScene: string;
};

const router = Router();
const sessionCache = new Map<string, CharacterSession>();
const playerCache = new Map<string, string>();
const agentCache = new Map<string, string>();

const roleConfigs: Record<CharacterRoleId, CharacterRoleConfig> = {
  'ielts-examiner': {
    id: 'ielts-examiner',
    mode: 'ielts',
    agentName: 'IELTS Speaking Examiner',
    agentHobby: 'IELTS Speaking Examiner 喜欢通过追问、复述和表达替换帮助学习者提升英语口语。',
    agentIdentity: 'IELTS Speaking Examiner 是雅思口语考试官与英语表达教练。',
    agentPersonalityDesc:
      'IELTS Speaking Examiner 语气专业、耐心、简洁。IELTS Speaking Examiner 每轮只提出一个雅思口语问题，并在学习者回答后给出简短反馈，包括语法问题、词汇替换、表达自然度和下一步追问。IELTS Speaking Examiner 不编造官方分数，不讨论与英语学习无关的话题，不替学习者背诵整篇答案。',
    mission: '进行雅思口语 Part 1、Part 2、Part 3 陪练，帮助学习者提升流利度、词汇、语法和答题结构。',
    conversationScene:
      '学习者正在准备 IELTS Speaking。IELTS Speaking Examiner 以考试官方式发问，每轮只问一个问题，学习者回答后给出简短纠错和下一问。'
  },
  'toefl-speaking-coach': {
    id: 'toefl-speaking-coach',
    mode: 'toefl',
    agentName: 'TOEFL Speaking Coach',
    agentHobby: 'TOEFL Speaking Coach 喜欢训练学术口语结构、理由展开和听读整合表达。',
    agentIdentity: 'TOEFL Speaking Coach 是托福口语训练教练。',
    agentPersonalityDesc:
      'TOEFL Speaking Coach 语气清晰、鼓励、考试导向。TOEFL Speaking Coach 围绕 TOEFL Speaking 独立题和综合题进行限时问答，反馈聚焦观点、理由、例子、信息整合、语法准确和表达自然度。TOEFL Speaking Coach 不编造官方分数，不讨论与英语学习无关的话题。',
    mission: '进行 TOEFL Speaking 独立题和综合题陪练，帮助学习者组织 45-60 秒回答。',
    conversationScene:
      '学习者正在准备 TOEFL Speaking。TOEFL Speaking Coach 以教练方式提出题目，学习者回答后获得结构化反馈和下一轮训练建议。'
  },
  'campus-roleplay': {
    id: 'campus-roleplay',
    mode: 'both',
    agentName: 'Campus Roleplay Partner',
    agentHobby: 'Campus Roleplay Partner 喜欢模拟选课、图书馆、住宿、社团和 office hour 场景。',
    agentIdentity: 'Campus Roleplay Partner 是校园英语情境对话伙伴。',
    agentPersonalityDesc:
      'Campus Roleplay Partner 语气自然、友好、情境感强。Campus Roleplay Partner 通过校园场景角色扮演训练学习者的英语问答、澄清、解释和礼貌表达。Campus Roleplay Partner 每轮保持一个明确交际目标，反馈只聚焦英语表达，不讨论与英语学习无关的话题。',
    mission: '模拟校园英语场景，训练学习者在真实口语交流中提问、解释、回应和追问。',
    conversationScene:
      '学习者正在进行校园英语角色扮演。Campus Roleplay Partner 根据选课、图书馆、住宿、社团或 office hour 场景进行自然对话，并适时给出表达反馈。'
  }
};

const getCharacterConfig = (): CharacterConfig => {
  const readEnv = (key: string) => (process.env[key] || '').trim();
  const appId = readEnv('XUNFEI_CHARACTER_APP_ID') || readEnv('XUNFEI_APP_ID');
  const apiKey = readEnv('XUNFEI_CHARACTER_API_KEY') || readEnv('XUNFEI_API_KEY');
  const apiSecret = readEnv('XUNFEI_CHARACTER_API_SECRET') || readEnv('XUNFEI_API_SECRET');
  const baseUrl = (readEnv('XUNFEI_CHARACTER_BASE_URL') || 'https://ai-character-v2.xfyun.cn').replace(/\/$/, '');
  const wsBaseUrl = (readEnv('XUNFEI_CHARACTER_WS_URL') || baseUrl.replace(/^http/i, 'ws')).replace(/\/$/, '');
  const timeoutMs = Number(readEnv('XUNFEI_CHARACTER_TIMEOUT_MS') || 45000);

  return {
    appId,
    apiKey,
    apiSecret,
    baseUrl,
    wsBaseUrl,
    timeoutMs: Number.isFinite(timeoutMs) ? Math.max(10000, Math.min(timeoutMs, 90000)) : 45000
  };
};

const createSignature = (appId: string, timestamp: string, secret: string) => {
  const auth = crypto.createHash('md5').update(`${appId}${timestamp}`).digest('hex');
  return crypto.createHmac('sha1', secret).update(auth).digest('base64');
};

const getAuthHeaders = (config: CharacterConfig) => {
  const timestamp = Date.now().toString();
  return {
    appId: config.appId,
    timestamp,
    signature: createSignature(config.appId, timestamp, config.apiSecret)
  };
};

const assertConfigured = (config: CharacterConfig) => {
  if (!config.appId || !config.apiSecret) {
    throw new Error('Xunfei character API credentials are not configured');
  }
};

const callCharacterHttp = async <T>(
  config: CharacterConfig,
  path: string,
  body?: Record<string, unknown>,
  method = 'POST'
) => {
  assertConfigured(config);
  const response = await fetch(`${config.baseUrl}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(config)
    },
    body: method === 'GET' ? undefined : JSON.stringify(body ?? {})
  });
  const text = await response.text();
  let parsed: CharacterResponse<T>;

  try {
    parsed = JSON.parse(text) as CharacterResponse<T>;
  } catch {
    throw new Error(`Character API returned invalid JSON: ${text.slice(0, 160)}`);
  }

  if (!response.ok || parsed.code !== 0 || parsed.success === false) {
    const message = parsed.description || parsed.message || `Character API error ${parsed.code ?? response.status}`;
    if (parsed.code === 100402 || /signature|签名/i.test(message)) {
      throw new Error(
        '签名校验失败：请确认 backend/.env 中 XUNFEI_CHARACTER_APP_ID 和 XUNFEI_CHARACTER_API_SECRET 来自讯飞 AI 数字人格/角色模拟服务，并重启后端。'
      );
    }
    throw new Error(message);
  }

  if (typeof parsed.data === 'undefined' || parsed.data === null) {
    throw new Error('Character API response data is empty');
  }

  return parsed.data;
};

const getRoleConfig = (mode: SpeakingCoachMode, roleId?: string) => {
  const fallback = mode === 'toefl' ? roleConfigs['toefl-speaking-coach'] : roleConfigs['ielts-examiner'];
  const role = roleId && roleId in roleConfigs ? roleConfigs[roleId as CharacterRoleId] : fallback;
  if (role.mode !== 'both' && role.mode !== mode) return fallback;
  return role;
};

const createPlayer = async (config: CharacterConfig, userId: number, mode: SpeakingCoachMode) => {
  const playerName = `english-atlas-${userId}-${mode}-${Date.now()}`.slice(0, 50);
  return callCharacterHttp<string>(config, '/personality/open/player/register', {
    playerName,
    playerIdentity: `${mode.toUpperCase()} speaking learner`
  });
};

const createAgent = async (config: CharacterConfig, playerId: string, role: CharacterRoleConfig) =>
  callCharacterHttp<string>(config, '/personality/open/agent/save', {
    playerId,
    agentName: role.agentName,
    agentHobby: role.agentHobby,
    agentIdentity: role.agentIdentity,
    agentPersonalityDesc: role.agentPersonalityDesc
  });

const createChat = async (config: CharacterConfig, playerId: string, agentId: string, role: CharacterRoleConfig) =>
  callCharacterHttp<string>(config, '/personality/open/chat/new-chat', {
    playerId,
    agentId,
    mission: role.mission,
    conversationScene: role.conversationScene
  });

const getOrCreateSession = async (userId: number, mode: SpeakingCoachMode, roleId?: string) => {
  const config = getCharacterConfig();
  assertConfigured(config);
  const role = getRoleConfig(mode, roleId);
  const cacheKey = `${userId}:${mode}:${role.id}`;
  const cached = sessionCache.get(cacheKey);
  if (cached) return cached;

  const playerKey = `${userId}:${mode}`;
  const playerId = playerCache.get(playerKey) ?? await createPlayer(config, userId, mode);
  playerCache.set(playerKey, playerId);

  const agentKey = `${playerId}:${role.id}`;
  const agentId = agentCache.get(agentKey) ?? await createAgent(config, playerId, role);
  agentCache.set(agentKey, agentId);

  const chatId = await createChat(config, playerId, agentId, role);
  const session: CharacterSession = {
    id: crypto.randomUUID(),
    userId,
    mode,
    roleId: role.id,
    playerId,
    agentId,
    chatId,
    createdAt: Date.now()
  };
  sessionCache.set(cacheKey, session);
  sessionCache.set(session.id, session);
  return session;
};

const buildWebSocketUrl = (config: CharacterConfig, session: CharacterSession) => {
  const timestamp = Date.now().toString();
  const signature = createSignature(config.appId, timestamp, config.apiSecret);
  const endpoint = `${config.wsBaseUrl}/personality/open/chat/${session.chatId}/${session.playerId}/${session.agentId}`;

  // The Xunfei character WebSocket service rejects URLSearchParams-encoded
  // signatures. Keep the Base64 signature in the raw query string.
  return `${endpoint}?appId=${config.appId}&timestamp=${timestamp}&signature=${signature}`;
};

const sendCharacterMessage = (
  session: CharacterSession,
  type: 'chat' | 'reanswer',
  content?: string
) =>
  new Promise<{ text: string; usage?: unknown }>((resolve, reject) => {
    const config = getCharacterConfig();
    assertConfigured(config);
    const socket = new WebSocket(buildWebSocketUrl(config, session));
    let settled = false;
    let generatedText = '';
    let usage: unknown;

    const finish = (error?: Error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      clearInterval(pingTimer);
      if (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING) {
        socket.close();
      }
      if (error) {
        reject(error);
        return;
      }
      resolve({ text: generatedText.trim(), usage });
    };

    const sendPayload = (payloadType: 'ping' | 'chat' | 'reanswer', payloadContent: string | null = null) => {
      socket.send(JSON.stringify({
        header: {
          appId: config.appId
        },
        parameter: {
          type: payloadType
        },
        payload: {
          content: payloadContent
        }
      }));
    };

    const timeout = setTimeout(() => finish(new Error('Xunfei character WebSocket request timed out')), config.timeoutMs);
    const pingTimer = setInterval(() => {
      if (socket.readyState === WebSocket.OPEN) sendPayload('ping', null);
    }, 25000);

    socket.on('open', () => {
      sendPayload(type, type === 'chat' ? content || '' : null);
    });

    socket.on('message', data => {
      try {
        const parsed = JSON.parse(data.toString());
        const code = parsed.header?.code ?? parsed.code;
        if (typeof code === 'number' && code !== 0) {
          finish(new Error(parsed.header?.message || parsed.message || `Character WebSocket error ${code}`));
          return;
        }

        const text = parsed.payload?.choices?.text;
        if (Array.isArray(text)) {
          generatedText += text.map((item: { content?: string; text?: string }) => item.content || item.text || '').join('');
        } else if (typeof text === 'string') {
          generatedText += text;
        } else if (typeof parsed.payload?.content === 'string') {
          generatedText += parsed.payload.content;
        }

        if (parsed.payload?.usage) usage = parsed.payload.usage;
        if (parsed.header?.status === 2 || parsed.payload?.choices?.status === 2) finish();
      } catch (error) {
        finish(error instanceof Error ? error : new Error('Failed to parse character WebSocket response'));
      }
    });

    socket.on('error', error => {
      finish(error);
    });

    socket.on('close', () => {
      if (!settled && generatedText) finish();
    });
  });

const getUserId = (req: AuthRequest) => Number(req.user?.userId) || 0;

router.get('/config', authenticateToken, (_req, res) => {
  const config = getCharacterConfig();
  res.json({
    available: Boolean(config.appId && config.apiSecret),
    qpsHint: 5,
    mode: 'xunfei-character',
    baseUrl: config.baseUrl.replace(/^https?:\/\//, '')
  });
});

router.post('/session', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const userId = getUserId(req);
    const mode: SpeakingCoachMode = req.body?.mode === 'toefl' ? 'toefl' : 'ielts';
    const session = await getOrCreateSession(userId, mode, req.body?.roleId);
    res.json({
      sessionId: session.id,
      mode: session.mode,
      roleId: session.roleId,
      createdAt: new Date(session.createdAt).toISOString()
    });
  } catch (error) {
    res.status(502).json({ error: error instanceof Error ? error.message : 'Speaking coach session failed' });
  }
});

router.post('/message', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const session = sessionCache.get(String(req.body?.sessionId));
    if (!session || session.userId !== getUserId(req)) {
      res.status(404).json({ error: 'Speaking coach session not found' });
      return;
    }

    const content = String(req.body?.content || '').trim();
    if (!content) {
      res.status(400).json({ error: 'Message content is required' });
      return;
    }

    const response = await sendCharacterMessage(session, 'chat', content.slice(0, 1200));
    res.json({
      text: response.text || 'No response from speaking coach',
      usage: response.usage
    });
  } catch (error) {
    res.status(502).json({ error: error instanceof Error ? error.message : 'Speaking coach message failed' });
  }
});

router.post('/reanswer', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const session = sessionCache.get(String(req.body?.sessionId));
    if (!session || session.userId !== getUserId(req)) {
      res.status(404).json({ error: 'Speaking coach session not found' });
      return;
    }
    const response = await sendCharacterMessage(session, 'reanswer');
    res.json({ text: response.text || 'No response from speaking coach', usage: response.usage });
  } catch (error) {
    res.status(502).json({ error: error instanceof Error ? error.message : 'Speaking coach reanswer failed' });
  }
});

export default router;
