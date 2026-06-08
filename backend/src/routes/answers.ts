import { Router } from 'express';
import { 
  submitAnswer, 
  getAnswers, 
  getEssay, 
  getUserResults, 
  getUserResultsByType, 
  getResultsWithCorrectAnswers 
} from '../controllers/answerController';

const router = Router();

router.post('/submit', submitAnswer);
router.get('/essay/:userId/:passageId/:questionType', getEssay);
router.get('/results/:userId', getUserResults);
router.get('/results/:userId/:questionType', getUserResultsByType);
router.get('/review/:userId/:passageId/:questionType', getResultsWithCorrectAnswers);
router.get('/:userId/:passageId/:questionType', getAnswers);

export default router; 
