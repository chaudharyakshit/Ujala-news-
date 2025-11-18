import express from 'express';
import mongoose from 'mongoose';
import { ArticleModel } from '../models/Article';

const router = express.Router();

function isDbConnected() {
  return mongoose.connection.readyState === 1;
}

// GET /robots.txt
router.get('/robots.txt', (_req, res) => {
  const body = [
    'User-agent: *',
    'Allow: /',
    'Sitemap: /sitemap.xml',
    '',
  ].join('\n');
  res.setHeader('Content-Type', 'text/plain');
  res.send(body);
});

// GET /sitemap.xml
router.get('/sitemap.xml', async (_req, res) => {
  const baseUrl = process.env.PUBLIC_BASE_URL || 'http://localhost:5173';

  const staticPaths = ['/', '/latest', '/search'];

  let articlePaths: string[] = [];
  if (isDbConnected()) {
    const slugs = await ArticleModel.find({ status: 'published' }).select('slug').limit(1000).lean();
    articlePaths = slugs.map((s: any) => `/article/${s.slug}`);
  } else {
    const mockSlugs = ['breaking-world-update', 'india-economy-outlook-2025', 'climate-and-energy-brief'];
    articlePaths = mockSlugs.map(s => `/article/${s}`);
  }

  const urls = [...staticPaths, ...articlePaths].map(p => `  <url><loc>${baseUrl}${p}</loc></url>`).join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`;

  res.setHeader('Content-Type', 'application/xml');
  res.send(xml);
});

export default router;
