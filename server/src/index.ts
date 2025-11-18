import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import mongoose from 'mongoose';
import 'dotenv/config';
import articlesRouter from './routes/articles';
import trendingRouter from './routes/trending';
import categoriesRouter from './routes/categories';
import searchRouter from './routes/search';
import authorsRouter from './routes/authors';
import seoRouter from './routes/seo';
import relatedRouter from './routes/related';
import feedRouter from './routes/feed';
import weatherRouter from './routes/weather';
import worldRouter from './routes/world';
import authRouter from './routes/auth';
import adminRouter from './routes/admin';

const PORT = process.env.PORT ? Number(process.env.PORT) : 4000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/ujwala_news';
const CORS_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:5173';

async function start() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('MongoDB connected');
  } catch (err) {
    console.error('MongoDB connection error:', err);
    console.warn('Starting API without database connection. Some endpoints may not work.');
  }

  const app = express();
  app.use(cors({ origin: CORS_ORIGIN }));
  app.use(express.json());
  app.use(morgan('dev'));

  // Health
  app.get('/api/health', (_req: express.Request, res: express.Response) => {
    const demoActive = process.env.DEMO_MODE === 'true' || (mongoose.connection && mongoose.connection.readyState !== 1);
    res.json({ ok: true, service: 'ujwala-news-api', demo: demoActive });
  });

  // Parsers
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));

  // Articles router
  app.use('/api/articles', articlesRouter);
  app.use('/api/trending', trendingRouter);
  app.use('/api/categories', categoriesRouter);
  app.use('/api/search', searchRouter);
  app.use('/api/authors', authorsRouter);
  app.use('/api/related', relatedRouter);
  app.use('/api/feed', feedRouter);
  app.use('/api/weather', weatherRouter);
  app.use('/api/world', worldRouter);
  app.use('/api/auth', authRouter);
  app.use('/api/admin', adminRouter);
  app.use('/', seoRouter); // serves /robots.txt and /sitemap.xml

  app.listen(PORT, () => {
    console.log(`API listening on http://localhost:${PORT}`);
  });
}

start();
