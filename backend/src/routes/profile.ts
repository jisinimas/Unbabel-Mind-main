import { Router } from 'express';
import { authenticateToken } from '../middleware/auth';

const router = Router();

const maskToken = (token: string) => {
  if (!token) return '';
  if (token.length <= 12) return 'Configured';
  return `${token.slice(0, 6)}...${token.slice(-4)}`;
};

router.get('/configs', authenticateToken, (req, res) => {
  try {
    const authReq = req as any;
    const userId = authReq.user?.userId;
    
    if (!userId) {
      res.status(401).json({ error: 'User not authenticated' });
      return;
    }
    
    const llmProvider = process.env.LLM_PROVIDER || 'openai-compatible';
    const configuredToken = process.env.LLM_API_KEY || process.env.OPENAI_API_KEY || '';
    const xunfeiConfigured = Boolean(
      process.env.XUNFEI_APP_ID &&
      process.env.XUNFEI_API_KEY &&
      process.env.XUNFEI_API_SECRET
    );
    const sparkXConfigured = Boolean(
      (process.env.SPARK_X_APP_ID || process.env.XUNFEI_APP_ID) &&
      (process.env.SPARK_X_API_KEY || process.env.XUNFEI_API_KEY) &&
      (process.env.SPARK_X_API_SECRET || process.env.XUNFEI_API_SECRET)
    );
    const tokenConfigured = llmProvider === 'spark-x'
      ? sparkXConfigured
      : llmProvider === 'xunfei-ws'
        ? xunfeiConfigured
        : configuredToken.length > 0;
    const llmModel = llmProvider === 'spark-x'
      ? 'Spark X1.5 + Spark X2'
      : process.env.LLM_MODEL || process.env.OPENAI_MODEL || 'gpt-3.5-turbo';
    const llmBaseUrl = llmProvider === 'spark-x'
      ? `${process.env.SPARK_X_SHORT_WS_URL || 'wss://spark-api.xf-yun.com/v1/x1'} / ${
          process.env.SPARK_X_LONG_WS_URL || 'wss://spark-api.xf-yun.com/x2'
        }`
      : process.env.LLM_API_BASE_URL || process.env.OPENAI_API_BASE_URL || 'https://api.openai.com';

    res.json({
      tokenConfigured,
      tokenPreview: llmProvider === 'spark-x'
        ? 'Spark X1.5/X2 configured'
        : llmProvider === 'xunfei-ws'
          ? 'Xunfei WebSocket configured'
          : maskToken(configuredToken),
      llmProvider,
      llmModel,
      llmBaseUrl
    });
  } catch (error) {
    console.error('Get configs error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/token', authenticateToken, (req, res) => {
  try {
    const authReq = req as any;
    const userId = authReq.user?.userId;
    
    if (!userId) {
      res.status(401).json({ error: 'User not authenticated' });
      return;
    }
    
    const { openaiToken } = req.body;
    
    if (!openaiToken) {
      res.status(400).json({ error: 'AI token is required' });
      return;
    }
    
    process.env.LLM_API_KEY = openaiToken;
    process.env.OPENAI_API_KEY = openaiToken;
    res.json({ message: 'Token updated successfully' });
  } catch (error) {
    console.error('Update token error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
