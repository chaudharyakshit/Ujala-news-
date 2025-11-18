import express from 'express';
import mongoose from 'mongoose';
import { ArticleModel } from '../models/Article';

const router = express.Router();

function isDbConnected() {
  return mongoose.connection.readyState === 1;
}

// GET /api/trending
router.get('/', async (_req, res) => {
  if (!isDbConnected()) {
    const items = [
      { slug: 'breaking-world-update', title: 'Breaking: World Update' },
      { slug: 'india-economy-outlook-2025', title: 'India Economy Outlook 2025' },
      { slug: 'climate-and-energy-brief', title: 'Climate and Energy Brief' },
    ];
    return res.json({ items });
  }

  // Simple heuristic: most recent featured
  const items = await ArticleModel.find({ status: 'published', isFeatured: true })
    .select('slug title')
    .sort({ publishedAt: -1 })
    .limit(5)
    .lean();

  return res.json({ items });
});

export default router;
