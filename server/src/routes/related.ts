import express from 'express';
import mongoose from 'mongoose';
import { ArticleModel } from '../models/Article';

const router = express.Router();

function isDbConnected() {
  return mongoose.connection.readyState === 1;
}

// GET /api/related/:slug
// Returns up to 6 related articles by same category or overlapping tags
router.get('/:slug', async (req, res) => {
  const { slug } = req.params;

  if (!isDbConnected()) {
    const mock = [
      { slug: 'breaking-world-update', title: 'Breaking: World Update', summary: 'Key developments from around the globe today.', imageUrl: 'https://images.unsplash.com/photo-1542370285-b8eb8317691e?w=800&q=80&auto=format&fit=crop' },
      { slug: 'india-economy-outlook-2025', title: 'India Economy Outlook 2025', summary: 'Analysts weigh in on growth, inflation, and opportunities.', imageUrl: 'https://images.unsplash.com/photo-1523246204610-869bdb6791de?w=800&q=80&auto=format&fit=crop' },
      { slug: 'climate-and-energy-brief', title: 'Climate and Energy Brief', summary: 'What you need to know about climate, energy, and policy.', imageUrl: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=800&q=80&auto=format&fit=crop' },
      { slug: 'analysis-markets', title: 'Markets weekly: Analysis & Outlook', summary: 'Stocks, rates, and sentiment.', imageUrl: 'https://picsum.photos/seed/markets/800/450' },
      { slug: 'tech-policy-update', title: 'Tech policy update', summary: 'Regulation and innovation at odds.', imageUrl: 'https://picsum.photos/seed/tech/800/450' },
      { slug: 'sports-focus', title: 'Sports focus: Weekend roundup', summary: 'Highlights from the pitch.', imageUrl: 'https://picsum.photos/seed/sports/800/450' },
    ];
    // Filter out the current slug and return the rest
    const items = mock.filter(a => a.slug !== slug).slice(0, 6);
    return res.json({ items });
  }

  const current = await ArticleModel.findOne({ slug }).select('_id category tags').lean();
  if (!current) return res.json({ items: [] });

  const items = await ArticleModel.find({
    _id: { $ne: current._id },
    status: 'published',
    $or: [
      { category: current.category },
      { tags: { $in: current.tags ?? [] } },
    ],
  })
    .select('slug title summary publishedAt')
    .sort({ publishedAt: -1 })
    .limit(6)
    .lean();

  return res.json({ items });
});

export default router;
