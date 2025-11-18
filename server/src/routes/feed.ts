import express from 'express';
import { curation } from '../state/curation';

const router = express.Router();

// Helper: map NewsAPI articles to our minimal shape
function mapArticle(a: any) {
  return {
    slug: a.url, // for external links we can use URL as slug and handle as external
    title: a.title || 'Untitled',
    summary: a.description || '',
    imageUrl: a.urlToImage || '',
    source: a.source?.name || '',
    publishedAt: a.publishedAt || new Date().toISOString(),
    url: a.url,
  };
}

// Rich mock with images for when no API key is provided
function mockFeed() {
  const now = new Date().toISOString();
  const hero = {
    slug: 'https://example.com/hero-1',
    title: 'Large hero headline showcasing the top story',
    summary: 'Summary of the top story with a compelling lead-in for readers.',
    imageUrl: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1200&q=80&auto=format&fit=crop',
    source: 'Ujwala News',
    publishedAt: now,
    url: 'https://example.com/hero-1',
  };
  const sidebar = [
    {
      slug: 'https://example.com/side-1',
      title: 'Sidebar headline one with two lines of text',
      imageUrl: 'https://images.unsplash.com/photo-1520975916090-3105956dac38?w=400&q=80&auto=format&fit=crop',
      summary: '—',
      source: 'Wire',
      publishedAt: now,
      url: 'https://example.com/side-1',
    },
    {
      slug: 'https://example.com/side-2',
      title: 'Sidebar headline two summarizing another key update',
      imageUrl: 'https://images.unsplash.com/photo-1495020689067-958852a7765e?w=400&q=80&auto=format&fit=crop',
      summary: '—',
      source: 'Wire',
      publishedAt: now,
      url: 'https://example.com/side-2',
    },
  ];
  const grid = Array.from({ length: 9 }).map((_, i) => ({
    slug: `https://example.com/card-${i+1}`,
    title: `Grid card headline ${i + 1}`,
    summary: 'Short two line description for the story card.',
    imageUrl: `https://picsum.photos/seed/u${i}/640/360`,
    source: 'Agency',
    publishedAt: now,
    url: `https://example.com/card-${i+1}`,
  }));
  const topics = ['Trending', 'Economy', 'Politics', 'Climate', 'Technology', 'Sports'];
  return { hero, sidebar, grid, topics };
}

// GET /api/feed
// Optional query: country (e.g., in, us), category (e.g., general, business)
router.get('/', async (req, res) => {
  const apiKey = process.env.NEWS_API_KEY;
  const country = String(req.query.country || 'in');
  const category = String(req.query.category || 'general');
  const q = String(req.query.q || '');

  if (!apiKey) {
    const data = mockFeed();
    return res.json({ ...data, sourceType: 'mock' });
  }

  try {
    const url = new URL('https://newsapi.org/v2/top-headlines');
    url.searchParams.set('country', country);
    url.searchParams.set('category', category);
    url.searchParams.set('pageSize', '30');
    if (q) url.searchParams.set('q', q);

    const r = await fetch(url.toString(), {
      headers: { 'X-Api-Key': apiKey },
    });
    if (!r.ok) throw new Error(`NewsAPI error ${r.status}`);
    const data = await r.json();
    const articles = Array.isArray(data.articles) ? data.articles : [];

    const mapped = articles.map(mapArticle).filter((a: any) => a.title && a.imageUrl);
    // Apply curation: remove hidden items and reflow hero/sidebar/grid
    const visible = mapped.filter((a: any) => !curation.isHidden(a.slug));
    const hero = visible[0] || mockFeed().hero;
    const sidebar = visible.slice(1, 3);
    const grid = visible.slice(3, 15);
    const topics = ['Trending', 'Economy', 'Politics', 'Climate', 'Technology', 'Sports'];

    return res.json({ hero, sidebar, grid, topics, sourceType: 'live' });
  } catch (e: any) {
    console.error('feed route error', e?.message || e);
    const data = mockFeed();
    return res.json({ ...data, sourceType: 'mock' });
  }
});

export default router;
