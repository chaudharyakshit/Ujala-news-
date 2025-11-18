import { useParams, useSearchParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';

type CatItem = { slug: string; title?: string; summary?: string; imageUrl?: string; url?: string };

const FEED_CATS = new Set(['business','technology','sports','health','science','entertainment']);

export default function Category() {
  const { slug } = useParams();
  const [params, setParams] = useSearchParams();
  const page = Number(params.get('page') || '1');

  const { data, isLoading } = useQuery<{ items: CatItem[]; kind: 'world' | 'feed' | 'category' } | null>({
    queryKey: ['category', slug, page],
    enabled: !!slug,
    queryFn: async () => {
      const s = String(slug);
      // World via Guardian/NewsAPI
      if (s === 'world') {
        const res = await api.get('/world');
        const items: CatItem[] = (res.data.items || []).map((i: any) => ({
          slug: i.slug || i.url,
          url: i.url || i.slug,
          title: i.title,
          summary: i.summary,
          imageUrl: i.imageUrl,
        }));
        return { items, kind: 'world' as const };
      }

      // NewsAPI feed-backed categories
      if (FEED_CATS.has(s)) {
        const res = await api.get('/feed', { params: { country: 'in', category: s } });
        const arr: CatItem[] = [];
        if (res.data.hero) arr.push({ slug: res.data.hero.slug, url: res.data.hero.url, title: res.data.hero.title, summary: res.data.hero.summary, imageUrl: res.data.hero.imageUrl });
        (res.data.sidebar || []).forEach((i: any) => arr.push({ slug: i.slug, url: i.url, title: i.title, summary: i.summary, imageUrl: i.imageUrl }));
        (res.data.grid || []).forEach((i: any) => arr.push({ slug: i.slug, url: i.url, title: i.title, summary: i.summary, imageUrl: i.imageUrl }));
        return { items: arr, kind: 'feed' as const };
      }

      // Fallback to internal category API with pagination
      const res = await api.get(`/categories/${s}/articles`, { params: { page } });
      const items: CatItem[] = (res.data.items || []);
      return { items, kind: 'category' as const };
    },
  });

  const items = data?.items ?? [];
  const kind = data?.kind ?? 'category';

  const nextPage = () => setParams({ page: String(page + 1) });
  const prevPage = () => setParams({ page: String(Math.max(1, page - 1)) });

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-4 py-4 md:py-6 space-y-6 md:space-y-8">
      <div className="flex items-center gap-2">
        <span className="inline-block h-5 w-1 bg-primary rounded" />
        <h1 className="text-3xl font-semibold capitalize">{slug}</h1>
      </div>

      {isLoading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-40 bg-slate-200 rounded animate-pulse" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <p className="text-slate-600">No articles found.</p>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {items.map((a, i) => (
            <article key={i} className="border rounded-lg overflow-hidden hover:shadow transition-shadow flex flex-col">
              {a.imageUrl && (
                <div className="w-full aspect-[16/9]">
                  <img src={a.imageUrl} alt="" className="w-full h-full object-cover" loading="lazy" />
                </div>
              )}
              <div className="p-4">
                <h3 className="font-semibold mb-1 leading-snug">
                  {a.url ? (
                    <a href={a.url} target="_blank" rel="noreferrer" className="hover:underline">{a.title}</a>
                  ) : (
                    <Link to={`/article/${a.slug}`} className="hover:underline">{a.title}</Link>
                  )}
                </h3>
                {a.summary && <p className="text-sm text-slate-600">{a.summary}</p>}
              </div>
            </article>
          ))}
        </div>
      )}

      {kind === 'category' && (
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button className="border px-3 py-1 disabled:opacity-50" onClick={prevPage} disabled={page <= 1}>Prev</button>
          <span className="text-sm text-slate-600">Page {page}</span>
          <button className="border px-3 py-1" onClick={nextPage}>Next</button>
        </div>
      )}
    </div>
  );
}
