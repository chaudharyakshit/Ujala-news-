import express from 'express';
import { requireAdmin, AuthRequest } from '../middleware/auth';
import { ArticleModel } from '../models/Article';
import { AuthorModel } from '../models/Author';
import { CategoryModel } from '../models/Category';
import mongoose from 'mongoose';
import { curation, CurationAction } from '../state/curation';

const router = express.Router();

// Protect all routes
router.use(requireAdmin);

function isDemo() {
  return process.env.DEMO_MODE === 'true' || mongoose.connection.readyState !== 1;
}

// In-memory demo store
type DemoArticle = {
  _id: string;
  title: string;
  slug: string;
  summary: string;
  content: string;
  coverImage?: { url?: string };
  author?: { name?: string } | string;
  category?: { slug?: string; name?: string } | string;
  isFeatured?: boolean;
  status?: 'draft'|'published'|'scheduled';
  publishedAt?: string;
};
const demoArticles: DemoArticle[] = [
  {
    _id: 'demo-1',
    title: 'Welcome to Ujwala Admin (Demo)',
    slug: 'welcome-admin-demo',
    summary: 'You are viewing demo articles. Create, edit and delete freely — no database required.',
    content: 'This is a demo article used when MongoDB is not connected. Use the Add Article form above to create more.',
    coverImage: { url: 'https://images.unsplash.com/photo-1522199710521-72d69614c702?q=80&w=1200' },
    author: { name: 'Demo Editor' },
    category: { slug: 'demo', name: 'Demo' },
    isFeatured: true,
    status: 'published',
    publishedAt: new Date().toISOString(),
  },
];

// GET /api/admin/articles
router.get('/articles', async (_req, res) => {
  if (isDemo()) {
    return res.json({ items: demoArticles });
  }
  const items = await ArticleModel.find({}).sort({ createdAt: -1 }).limit(100).populate('author category');
  res.json({ items });
});

// POST /api/admin/articles
router.post('/articles', async (req: AuthRequest, res) => {
  try {
    const { title, slug, summary, content, coverImageUrl, authorName, categorySlug, isFeatured, status, publishedAt } = req.body || {};
    if (!title || !slug || !summary || !content || !authorName || !categorySlug) {
      return res.status(400).json({ error: 'missing_fields' });
    }
    if (isDemo()) {
      const doc: DemoArticle = {
        _id: 'demo-' + Math.random().toString(36).slice(2, 9),
        title, slug, summary, content,
        coverImage: { url: coverImageUrl },
        author: { name: authorName },
        category: { slug: categorySlug, name: categorySlug },
        isFeatured: !!isFeatured,
        status: (status || 'draft'),
        publishedAt: publishedAt || new Date().toISOString(),
      };
      demoArticles.unshift(doc);
      return res.json({ ok: true, id: doc._id });
    }
    // DB-backed
    let author = await AuthorModel.findOne({ name: authorName });
    if (!author) author = await AuthorModel.create({ name: authorName, slug: authorName.toLowerCase().replace(/\s+/g,'-') });
    const category = await CategoryModel.findOne({ slug: categorySlug });
    if (!category) return res.status(400).json({ error: 'invalid_category' });
    const doc = await ArticleModel.create({
      title, slug, summary, content,
      coverImage: { url: coverImageUrl },
      author: author._id,
      category: category._id,
      isFeatured: !!isFeatured,
      status: status || 'draft',
      publishedAt: publishedAt ? new Date(publishedAt) : undefined,
    });
    res.json({ ok: true, id: doc.id });
  } catch (e: any) {
    console.error('admin create article error', e?.message || e);
    res.status(500).json({ error: 'create_failed' });
  }
});

// PATCH /api/admin/articles/:id
router.patch('/articles/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { title, slug, summary, content, coverImageUrl, authorName, categorySlug, isFeatured, status, publishedAt } = req.body || {};
    if (isDemo()) {
      const idx = demoArticles.findIndex(a => a._id === id);
      if (idx === -1) return res.status(404).json({ error: 'not_found' });
      const t = demoArticles[idx];
      demoArticles[idx] = {
        ...t,
        ...(title != null ? { title } : {}),
        ...(slug != null ? { slug } : {}),
        ...(summary != null ? { summary } : {}),
        ...(content != null ? { content } : {}),
        ...(coverImageUrl != null ? { coverImage: { url: coverImageUrl } } : {}),
        ...(typeof isFeatured === 'boolean' ? { isFeatured } : {}),
        ...(status ? { status } : {}),
        ...(publishedAt ? { publishedAt } : {}),
        ...(authorName ? { author: { name: authorName } } : {}),
        ...(categorySlug ? { category: { slug: categorySlug, name: categorySlug } } : {}),
      };
      return res.json({ ok: true });
    }
    const update: any = {};
    if (title != null) update.title = title;
    if (slug != null) update.slug = slug;
    if (summary != null) update.summary = summary;
    if (content != null) update.content = content;
    if (coverImageUrl != null) update.coverImage = { url: coverImageUrl };
    if (typeof isFeatured === 'boolean') update.isFeatured = isFeatured;
    if (status) update.status = status;
    if (publishedAt) update.publishedAt = new Date(publishedAt);
    if (authorName) {
      let author = await AuthorModel.findOne({ name: authorName });
      if (!author) author = await AuthorModel.create({ name: authorName, slug: authorName.toLowerCase().replace(/\s+/g,'-') });
      update.author = author._id;
    }
    if (categorySlug) {
      const category = await CategoryModel.findOne({ slug: categorySlug });
      if (!category) return res.status(400).json({ error: 'invalid_category' });
      update.category = category._id;
    }
    await ArticleModel.findByIdAndUpdate(id, update);
    res.json({ ok: true });
  } catch (e: any) {
    console.error('admin update article error', e?.message || e);
    res.status(500).json({ error: 'update_failed' });
  }
});

// DELETE /api/admin/articles/:id
router.delete('/articles/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (isDemo()) {
      const idx = demoArticles.findIndex(a => a._id === id);
      if (idx !== -1) demoArticles.splice(idx, 1);
      return res.json({ ok: true });
    }
    await ArticleModel.findByIdAndDelete(id);
    res.json({ ok: true });
  } catch (e: any) {
    console.error('admin delete article error', e?.message || e);
    res.status(500).json({ error: 'delete_failed' });
  }
});

export default router;
// ----- Extra admin utilities for feed curation -----

function mapExternalArticle(a: any) {
  return {
    slug: a.url,
    title: a.title || 'Untitled',
    summary: a.description || '',
    imageUrl: a.urlToImage || '',
    source: a.source?.name || '',
    publishedAt: a.publishedAt || new Date().toISOString(),
    url: a.url,
  };
}

async function getExternalFeed(params: { country: string; category: string; q?: string }) {
  const apiKey = process.env.NEWS_API_KEY;
  if (!apiKey) {
    // simple mock (short)
    const now = new Date().toISOString();
    const items = Array.from({ length: 10 }).map((_, i) => ({
      slug: `https://example.com/demo-${i+1}`,
      title: `Demo wire ${i+1}`,
      summary: 'Demo wire summary',
      imageUrl: `https://picsum.photos/seed/w${i}/640/360`,
      source: 'DemoWire',
      publishedAt: now,
      url: `https://example.com/demo-${i+1}`,
    }));
    return items;
  }
  const url = new URL('https://newsapi.org/v2/top-headlines');
  url.searchParams.set('country', params.country || 'in');
  url.searchParams.set('category', params.category || 'general');
  url.searchParams.set('pageSize', '50');
  if (params.q) url.searchParams.set('q', params.q);
  const r = await fetch(url.toString(), { headers: { 'X-Api-Key': apiKey } });
  if (!r.ok) throw new Error(`NewsAPI error ${r.status}`);
  const data = await r.json();
  const articles = Array.isArray(data.articles) ? data.articles : [];
  const mapped = articles.map(mapExternalArticle).filter((a: any) => a.title && a.imageUrl);
  return mapped;
}

// GET /api/admin/feed - view latest external feed with curation flags
router.get('/feed', async (req, res) => {
  try {
    const country = String(req.query.country || 'in');
    const category = String(req.query.category || 'general');
    const q = req.query.q ? String(req.query.q) : undefined;
    const items = await getExternalFeed({ country, category, q });
    const withFlags = items.map((it: any) => ({
      ...it,
      hidden: curation.isHidden(it.slug),
      approved: curation.isApproved(it.slug),
    }));
    res.json({ items: withFlags });
  } catch (e: any) {
    console.error('admin feed error', e?.message || e);
    res.status(500).json({ error: 'feed_failed' });
  }
});

// POST /api/admin/curate { slug, action }
router.post('/curate', async (req, res) => {
  try {
    const { slug, action } = req.body || {};
    if (!slug || !action) return res.status(400).json({ error: 'missing_fields' });
    curation.apply(String(slug), String(action) as CurationAction);
    res.json({ ok: true });
  } catch (e: any) {
    console.error('admin curate error', e?.message || e);
    res.status(500).json({ error: 'curate_failed' });
  }
});
