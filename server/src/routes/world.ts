import express from 'express';

const router = express.Router();

function mapGuardian(r: any) {
  return {
    slug: r.webUrl,
    url: r.webUrl,
    title: r.webTitle,
    summary: r.fields?.trailText?.replace(/<[^>]+>/g, '') || '',
    imageUrl: r.fields?.thumbnail || '',
    source: 'The Guardian',
    publishedAt: r.webPublicationDate,
  };
}

function mapNewsApi(a: any) {
  return {
    slug: a.url,
    url: a.url,
    title: a.title || 'Untitled',
    summary: a.description || '',
    imageUrl: a.urlToImage || '',
    source: a.source?.name || 'NewsAPI',
    publishedAt: a.publishedAt,
  };
}

function mockWorld() {
  const now = new Date().toISOString();
  const items = Array.from({ length: 8 }).map((_, i) => ({
    slug: `https://example.com/world-${i+1}`,
    url: `https://example.com/world-${i+1}`,
    title: `World headline ${i + 1}`,
    summary: 'Global development and analysis.',
    imageUrl: `https://picsum.photos/seed/world${i}/640/360`,
    source: 'Wire',
    publishedAt: now,
  }));
  return { items, sourceType: 'mock' as const };
}

// GET /api/world
router.get('/', async (_req, res) => {
  const guardianKey = process.env.GUARDIAN_API_KEY;
  const newsKey = process.env.NEWS_API_KEY;

  // Try Guardian first
  if (guardianKey) {
    try {
      const url = new URL('https://content.guardianapis.com/world');
      url.searchParams.set('api-key', guardianKey);
      url.searchParams.set('show-fields', 'trailText,thumbnail');
      url.searchParams.set('page-size', '20');
      const r = await fetch(url.toString());
      if (!r.ok) throw new Error('guardian failed');
      const data = await r.json();
      const results = data?.response?.results || [];
      const items = results.map(mapGuardian).filter((i: any) => i.title && i.imageUrl);
      if (items.length) return res.json({ items, sourceType: 'guardian' });
    } catch (e) {
      console.error('world guardian error', (e as any)?.message || e);
    }
  }

  // Fallback to NewsAPI
  if (newsKey) {
    try {
      const url = new URL('https://newsapi.org/v2/everything');
      url.searchParams.set('q', 'world');
      url.searchParams.set('pageSize', '20');
      const r = await fetch(url.toString(), { headers: { 'X-Api-Key': newsKey } });
      if (!r.ok) throw new Error('newsapi world failed');
      const data = await r.json();
      const items = (data.articles || []).map(mapNewsApi).filter((i: any) => i.title && i.imageUrl);
      if (items.length) return res.json({ items, sourceType: 'newsapi' });
    } catch (e) {
      console.error('world newsapi error', (e as any)?.message || e);
    }
  }

  return res.json(mockWorld());
});

export default router;
