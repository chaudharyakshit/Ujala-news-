import express from 'express';
import mongoose from 'mongoose';
import { ArticleModel } from '../models/Article';

const router = express.Router();

function isDbConnected() {
  return mongoose.connection.readyState === 1;
}

// GET /api/search?q=term&page=1&limit=12
router.get('/', async (req, res) => {
  const q = String(req.query.q || '').trim();
  const page = Math.max(parseInt(String(req.query.page || '1'), 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(String(req.query.limit || '12'), 10) || 12, 1), 50);
  const skip = (page - 1) * limit;

  if (!q) return res.json({ items: [], page, total: 0 });

  if (!isDbConnected()) {
    const mockArticles = [
      { slug: 'breaking-world-update', title: 'Breaking: World Update', summary: 'Key developments from around the globe today.' },
      { slug: 'india-economy-outlook-2025', title: 'India Economy Outlook 2025', summary: 'Analysts weigh in on growth, inflation, and opportunities.' },
      { slug: 'climate-and-energy-brief', title: 'Climate and Energy Brief', summary: 'What you need to know about climate, energy, and policy.' },
    ];
    const lc = q.toLowerCase();
    const filtered = mockArticles.filter(a =>
      (a.title?.toLowerCase().includes(lc) || a.summary?.toLowerCase().includes(lc))
    );
    const items = filtered.slice(skip, skip + limit);
    return res.json({ items, page, total: filtered.length });
  }

  // Use a simple text index or regex if text index not set.
  const regex = new RegExp(q, 'i');
  const [items, total] = await Promise.all([
    ArticleModel.find({ status: 'published', $or: [{ title: regex }, { summary: regex }, { content: regex }] })
      .select('slug title summary publishedAt')
      .sort({ publishedAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    ArticleModel.countDocuments({ status: 'published', $or: [{ title: regex }, { summary: regex }, { content: regex }] }),
  ]);

  return res.json({ items, page, total });
});

export default router;
