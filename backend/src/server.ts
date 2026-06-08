import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import apiRoutes from './routes/api';
import { initUsersTable } from './models/User';
import { initAnswersTable } from './models/Answer';
import { initEssaysTable } from './models/Essay';
import { initQuestionsTable } from './models/Question';
import { initResultsTable } from './models/Result';
import { getAllowedCorsOrigins, isProduction } from './config/security';

dotenv.config();

const app = express();
const port = process.env.PORT || 3001;
const allowedCorsOrigins = getAllowedCorsOrigins();

app.use(cors({
  origin: (origin, callback) => {
    const allowAllDevelopmentOrigins = !isProduction() && allowedCorsOrigins.length === 0;

    if (!origin || allowAllDevelopmentOrigins || allowedCorsOrigins.includes(origin)) {
      callback(null, true);
      return;
    }

    callback(new Error('Not allowed by CORS'));
  },
  credentials: true
}));
app.use(express.json({ limit: '1mb' }));

app.get('/', (req, res) => {
  res.json({ message: 'Backend API is running' });
});

app.use('/api', apiRoutes);

const startServer = async () => {
  try {
    await initUsersTable();
    await initAnswersTable();
    await initEssaysTable();
    await initQuestionsTable();
    await initResultsTable();
    
    console.log('Database initialized successfully');
    
    app.listen(port, () => {
      console.log(`Server running on port ${port}`);
    });
  } catch (error) {
    console.error('Failed to initialize database:', error);
    process.exit(1);
  }
};

startServer(); 
