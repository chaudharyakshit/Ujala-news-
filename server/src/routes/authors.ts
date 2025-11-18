import express from 'express';
import mongoose from 'mongoose';
import { AuthorModel } from '../models/Author';
import { ArticleModel } from '../models/Article';

const router = express.Router();

function isDbConnected() {
  return mongoose.connection.readyState === 1;
}

// GET /api/authors/:slug
router.get('/:slug', async (req, res) => {
  const { slug } = req.params;

  if (!isDbConnected()) {
    const mock = {
      name: 'Ujwala Staff',
      slug: 'ujwala-staff',
      bio: 'Ujwala News editorial team.',
      avatarUrl: '',
    };
    return res.json({ author: slug === mock.slug ? mock : null });
  }

  const author = await AuthorModel.findOne({ slug }).select('name slug bio avatarUrl').lean();
  return res.json({ author: author || null });
});

// GET /api/authors/:slug/articles
router.get('/:slug/articles', async (req, res) => {
  const { slug } = req.params;
  const page = Math.max(parseInt(String(req.query.page || '1'), 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(String(req.query.limit || '12'), 10) || 12, 1), 50);
  const skip = (page - 1) * limit;

  if (!isDbConnected()) {
    const mockAuthorSlug = 'ujwala-staff';
    const mockArticles = [
      { slug: 'breaking-world-update', title: 'Breaking: World Update', summary: 'Key developments from around the globe today.' },
      { slug: 'india-economy-outlook-2025', title: 'India Economy Outlook 2025', summary: 'Analysts weigh in on growth, inflation, and opportunities.' },
    ];
    const items = slug === mockAuthorSlug ? mockArticles.slice(skip, skip + limit) : [];
    return res.json({ items, page, total: slug === mockAuthorSlug ? mockArticles.length : 0 });
  }

  const author = await AuthorModel.findOne({ slug }).lean();
  if (!author) return res.json({ items: [], page, total: 0 });

  const [items, total] = await Promise.all([
    ArticleModel.find({ author: author._id, status: 'published' })
      .select('slug title summary publishedAt')
      .sort({ publishedAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    ArticleModel.countDocuments({ author: author._id, status: 'published' }),
  ]);

  return res.json({ items, page, total });
});

export default router;
