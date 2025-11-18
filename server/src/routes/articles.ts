import express from 'express';
import mongoose from 'mongoose';
import { ArticleModel } from '../models/Article';

const router = express.Router();

// Helper to know if DB is connected
function isDbConnected() {
  // 1 or 2 means connected/connecting; consider 1 as healthy
  return mongoose.connection.readyState === 1;
}

// GET /api/articles
router.get('/', async (req, res) => {
  const page = Math.max(parseInt(String(req.query.page || '1'), 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(String(req.query.limit || '12'), 10) || 12, 1), 50);
  const skip = (page - 1) * limit;

  if (!isDbConnected()) {
    // Fallback: keep in sync with mock in detail route
    const now = new Date();
    const mockArticles = [
      {
        slug: 'breaking-world-update',
        title: 'Breaking: World Update',
        summary: 'Key developments from around the globe today.',
        authorName: 'Ujwala Staff',
        publishedAt: now.toISOString(),
        imageUrl: 'https://images.unsplash.com/photo-1542370285-b8eb8317691e?w=1200&q=80&auto=format&fit=crop',
        tags: ['world','breaking'],
      },
      {
        slug: 'india-economy-outlook-2025',
        title: 'India Economy Outlook 2025',
        summary: 'Analysts weigh in on growth, inflation, and opportunities.',
        authorName: 'Ujwala Staff',
        publishedAt: new Date(now.getTime() - 3600000).toISOString(),
        imageUrl: 'https://images.unsplash.com/photo-1523246204610-869bdb6791de?w=1200&q=80&auto=format&fit=crop',
        tags: ['india','economy'],
      },
      {
        slug: 'climate-and-energy-brief',
        title: 'Climate and Energy Brief',
        summary: 'What you need to know about climate, energy, and policy.',
        authorName: 'Ujwala Staff',
        publishedAt: new Date(now.getTime() - 7200000).toISOString(),
        imageUrl: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=1200&q=80&auto=format&fit=crop',
        tags: ['climate','energy'],
      },
    ];
    const items = mockArticles.slice(skip, skip + limit);
    return res.json({ items, page, total: mockArticles.length });
  }

  const [items, total] = await Promise.all([
    ArticleModel.find({ status: 'published' })
      .select('slug title summary publishedAt')
      .sort({ publishedAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    ArticleModel.countDocuments({ status: 'published' }),
  ]);

  return res.json({ items, page, total });
});

// GET /api/articles/:slug
router.get('/:slug', async (req, res) => {
  const { slug } = req.params;

  if (!isDbConnected()) {
    const now = new Date();
    const mockArticles = [
      {
        slug: 'breaking-world-update',
        title: 'Breaking: World Update',
        summary: 'Key developments from around the globe today.',
        content:
          'Full article body for Breaking: World Update. This is placeholder text showcasing how content will render in the article page.',
        authorName: 'Ujwala Staff',
        publishedAt: now.toISOString(),
        imageUrl: 'https://images.unsplash.com/photo-1542370285-b8eb8317691e?w=1200&q=80&auto=format&fit=crop',
        tags: ['world','breaking'],
      },
      {
        slug: 'india-economy-outlook-2025',
        title: 'India Economy Outlook 2025',
        summary: 'Analysts weigh in on growth, inflation, and opportunities.',
        content:
          'Detailed analysis of India’s economy in 2025. This content will be replaced by CMS-driven data later.',
        authorName: 'Ujwala Staff',
        publishedAt: new Date(now.getTime() - 3600000).toISOString(),
        imageUrl: 'https://images.unsplash.com/photo-1523246204610-869bdb6791de?w=1200&q=80&auto=format&fit=crop',
        tags: ['india','economy'],
      },
      {
        slug: 'climate-and-energy-brief',
        title: 'Climate and Energy Brief',
        summary: 'What you need to know about climate, energy, and policy.',
        content:
          'A concise briefing on climate and energy. Content is mocked for development without a database.',
        authorName: 'Ujwala Staff',
        publishedAt: new Date(now.getTime() - 7200000).toISOString(),
        imageUrl: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=1200&q=80&auto=format&fit=crop',
        tags: ['climate','energy'],
      },
    ];
    const article = mockArticles.find(a => a.slug === slug) || null;
    return res.json({ slug, article });
  }

  const article = await ArticleModel.findOne({ slug, status: 'published' })
    .populate('author', 'name slug avatarUrl')
    .populate('category', 'name slug')
    .populate('tags', 'name slug')
    .lean();

  return res.json({ slug, article: article || null });
});

export default router;
