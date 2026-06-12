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
    const tokenConfigured = llmProvider === 'xunfei-ws'
      ? xunfeiConfigured
      : configuredToken.length > 0;

    res.json({
      tokenConfigured,
      tokenPreview: llmProvider === 'xunfei-ws' ? 'Xunfei WebSocket configured' : maskToken(configuredToken),
      llmProvider,
      llmModel: process.env.LLM_MODEL || process.env.OPENAI_MODEL || 'gpt-3.5-turbo',
      llmBaseUrl: process.env.LLM_API_BASE_URL || process.env.OPENAI_API_BASE_URL || 'https://api.openai.com'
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
