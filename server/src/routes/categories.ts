import express from 'express';
import mongoose from 'mongoose';
import { ArticleModel } from '../models/Article';
import { CategoryModel } from '../models/Category';

const router = express.Router();

function isDbConnected() {
  return mongoose.connection.readyState === 1;
}

// GET /api/categories
router.get('/', async (_req, res) => {
  if (!isDbConnected()) {
    // Minimal mock categories
    return res.json({ items: [
      { name: 'World', slug: 'world' },
      { name: 'India', slug: 'india' },
      { name: 'Business', slug: 'business' },
    ]});
  }
  const items = await CategoryModel.find().select('name slug').sort({ name: 1 }).lean();
  return res.json({ items });
});

// GET /api/categories/:slug/articles
router.get('/:slug/articles', async (req, res) => {
  const { slug } = req.params;
  const page = Math.max(parseInt(String(req.query.page || '1'), 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(String(req.query.limit || '12'), 10) || 12, 1), 50);
  const skip = (page - 1) * limit;

  if (!isDbConnected()) {
    // Mock fallback uses same articles from articles route
    const mockArticles = [
      { slug: 'breaking-world-update', title: 'Breaking: World Update', summary: 'Key developments from around the globe today.', categorySlug: 'world' },
      { slug: 'india-economy-outlook-2025', title: 'India Economy Outlook 2025', summary: 'Analysts weigh in on growth, inflation, and opportunities.', categorySlug: 'india' },
      { slug: 'climate-and-energy-brief', title: 'Climate and Energy Brief', summary: 'What you need to know about climate, energy, and policy.', categorySlug: 'world' },
    ];
    const filtered = mockArticles.filter(a => a.categorySlug === slug);
    const items = filtered.slice(skip, skip + limit).map(({ categorySlug, ...rest }) => rest);
    return res.json({ items, page, total: filtered.length });
  }

  const category = await CategoryModel.findOne({ slug }).lean();
  if (!category) return res.json({ items: [], page, total: 0 });

  const [items, total] = await Promise.all([
    ArticleModel.find({ category: category._id, status: 'published' })
      .select('slug title summary publishedAt')
      .sort({ publishedAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    ArticleModel.countDocuments({ category: category._id, status: 'published' }),
  ]);

  return res.json({ items, page, total });
});

export default router;
