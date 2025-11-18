import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { useEffect, useState } from 'react';

type FeedItem = {
  slug: string;
  title: string;
  summary?: string;
  imageUrl?: string;
  source?: string;
  publishedAt?: string;
  url?: string; // external link
};

export default function Home() {
  const [country] = useState<'in' | 'us'>('in');
  const [category, setCategory] = useState<'general' | 'business' | 'technology' | 'sports' | 'health' | 'science' | 'entertainment'>('general');

  // Initialize from localStorage
  useEffect(() => {
    try {
      const savedCategory = localStorage.getItem('feed:category') as any;
      if (savedCategory) setCategory(savedCategory);
    } catch {}
  }, []);

  // Persist on change
  useEffect(() => {
    try {
      localStorage.setItem('feed:category', category);
    } catch {}
  }, [category]);

  // Listen to header controls
  useEffect(() => {
    const handler = (e: any) => {
      if (e?.detail?.category) setCategory(e.detail.category);
    };
    window.addEventListener('feed:controls' as any, handler);
    return () => window.removeEventListener('feed:controls' as any, handler);
  }, []);

  const feed = useQuery({
    queryKey: ['feed', 'home', country, category],
    queryFn: async () => (await api.get('/feed', { params: { country, category, q: 'Delhi NCR OR Delhi' } })).data as {
      hero: FeedItem;
      sidebar: FeedItem[];
      grid: FeedItem[];
      topics: string[];
      sourceType?: 'live' | 'mock';
    },
  });

  const weather = useQuery({
    queryKey: ['weather', 'delhi-ncr'],
    queryFn: async () => (await api.get('/weather', { params: { city: 'Delhi NCR' } })).data as any,
  });

  // Additional rails
  const world = useQuery({
    queryKey: ['world'],
    queryFn: async () => (await api.get('/world')).data as { items: FeedItem[]; sourceType?: string },
  });
  const sports = useQuery({
    queryKey: ['feed', 'sports'],
    queryFn: async () => (await api.get('/feed', { params: { country: 'in', category: 'sports' } })).data as { grid: FeedItem[]; hero?: FeedItem; sidebar?: FeedItem[] },
  });
  const tech = useQuery({
    queryKey: ['feed', 'technology'],
    queryFn: async () => (await api.get('/feed', { params: { country: 'in', category: 'technology' } })).data as { grid: FeedItem[]; hero?: FeedItem; sidebar?: FeedItem[] },
  });

  return (
    <div className="site-container py-4 space-y-6 md:py-6 md:space-y-8">
      {/* Feed controls */}
      <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-sm">
        <label className="flex items-center gap-2">
          <span className="text-slate-600">Category</span>
          <select value={category} onChange={e => setCategory(e.target.value as any)} className="border rounded px-2 py-1">
            <option value="general">General</option>
            <option value="business">Business</option>
            <option value="technology">Technology</option>
            <option value="sports">Sports</option>
            <option value="health">Health</option>
            <option value="science">Science</option>
            <option value="entertainment">Entertainment</option>
          </select>
        </label>
        <span className="text-slate-400">Country: {country.toUpperCase()}</span>

        {/* Weather widget */}
        <div className="ml-auto inline-flex items-center gap-2 sm:gap-3 border rounded px-2 sm:px-3 py-1 bg-white/70">
          {weather.isLoading ? (
            <span className="text-slate-400">Weather…</span>
          ) : weather.data?.current ? (
            <>
              <span className="text-slate-600 hidden sm:inline">Delhi NCR</span>
              <span className="font-semibold">{Math.round(weather.data.current.temperature)}°C</span>
              {weather.data.daily && (
                <span className="text-xs text-slate-500">H {Math.round(weather.data.daily.temperature_2m_max?.[0])} / L {Math.round(weather.data.daily.temperature_2m_min?.[0])}</span>
              )}
            </>
          ) : (
            <span className="text-slate-300">—</span>
          )}
        </div>
      </div>
      {/* Trending topics chip row */}
      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-sm">
        <span className="text-slate-600">Trending:</span>
        {(feed.data?.topics ?? ['World', 'Politics', 'Economy']).map((t, i) => (
          <span key={i} className="px-3 py-1 rounded-full bg-slate-100 hover:bg-slate-200 cursor-default">{t}</span>
        ))}
        {/* sourceType badge removed as requested */}
      </div>

      {/* Hero + Sidebar */}
      {feed.isLoading ? (
        <div className="grid tablet:grid-cols-2 laptop:grid-cols-3 gap-6 animate-pulse">
          <div className="lg:col-span-2 h-72 bg-slate-200 rounded"/>
          <div className="space-y-3">
            <div className="h-20 bg-slate-200 rounded"/>
            <div className="h-20 bg-slate-200 rounded"/>
            <div className="h-20 bg-slate-200 rounded"/>
          </div>
        </div>
      ) : (
        <div className="grid tablet:grid-cols-2 laptop:grid-cols-3 gap-4 sm:gap-6">
          {/* Hero card */}
          <a href={feed.data?.hero.url || feed.data?.hero.slug} target="_blank" rel="noreferrer" className="group tablet:col-span-2 laptop:col-span-2 block overflow-hidden rounded-lg hover:shadow-lg transition-shadow">
            {feed.data?.hero.imageUrl && (
              <div className="w-full aspect-video lg:h-80 lg:aspect-auto">
                <img src={feed.data.hero.imageUrl} alt={feed.data.hero.title} className="w-full h-full object-cover" loading="eager" decoding="async" sizes="(max-width:600px) 100vw, (max-width:1024px) 100vw, (max-width:1366px) 66vw, 66vw" />
              </div>
            )}
            <div className="p-4">
              <h1 className="text-2xl md:text-3xl font-semibold group-hover:underline">{feed.data?.hero.title}</h1>
              {feed.data?.hero.summary && <p className="mt-2 text-slate-700">{feed.data.hero.summary}</p>}
              <p className="mt-2 text-xs text-slate-500">{feed.data?.hero.source} {feed.data?.hero.publishedAt ? '• ' + new Date(feed.data.hero.publishedAt).toLocaleString() : ''}</p>
            </div>
          </a>

          {/* Sidebar headlines */}
          <div className="space-y-3 sm:space-y-4">
            {(feed.data?.sidebar ?? []).map((s, i) => (
              <a key={i} href={s.url || s.slug} target="_blank" rel="noreferrer" className="card flex gap-3 overflow-hidden">
                {s.imageUrl && (
                  <div className="w-24 sm:w-28 shrink-0 aspect-[16/10]">
                    <img src={s.imageUrl} alt="" className="w-full h-full object-cover" loading="lazy" decoding="async" sizes="(max-width:600px) 100vw, (max-width:1024px) 50vw, 33vw" />
                  </div>
                )}
                <div className="p-3">
                  <h3 className="font-semibold leading-snug hover:underline">{s.title}</h3>
                  <p className="text-xs text-slate-500 mt-1">{s.source}</p>
                </div>
              </a>
            ))}
          </div>
        </div>
      )}

      {/* Editor's Picks (brand styled) */}
      {!feed.isLoading && (feed.data?.grid?.length ?? 0) > 0 && (
        <section>
<div className="flex items-center justify-between mb-4">
            <h2 className="rail-title"><span className="rail-bar" /> Editor’s Picks</h2>
            <span className="text-xs text-slate-500">Curated</span>
          </div>
          <div className="grid tablet:grid-cols-2 laptop:grid-cols-3 gap-4 sm:gap-6">
            {(feed.data?.grid.slice(0, 6) ?? []).map((p, i) => (
              <a key={i} href={p.url || p.slug} target="_blank" rel="noreferrer" className="group card-pressable flex flex-col">
                {p.imageUrl && (
                  <div className="w-full aspect-[16/9]">
                    <img src={p.imageUrl} alt="" className="w-full h-full object-cover group-hover:opacity-95 transition" loading="lazy" decoding="async" sizes="(max-width:600px) 100vw, (max-width:1024px) 50vw, 33vw" />
                  </div>
                )}
                <div className="p-4 flex-1 flex flex-col">
<span className="badge-accent">Editor’s Pick</span>
                  <h3 className="mt-2 font-semibold leading-snug group-hover:underline">{p.title}</h3>
                  {p.summary && <p className="mt-1 text-sm text-slate-600">{p.summary}</p>}
                </div>
              </a>
            ))}
          </div>
        </section>
      )}

      {/* Grid cards */}
      <section>
<h2 className="rail-title mb-2"><span className="rail-bar" /> More stories</h2><div className="rail-divider"/>
        {feed.isLoading ? (
          <div className="grid tablet:grid-cols-2 laptop:grid-cols-3 gap-6 animate-pulse">
            {Array.from({ length: 9 }).map((_, i) => (
              <div key={i} className="h-40 bg-slate-200 rounded" />
            ))}
          </div>
        ) : (
          <div className="grid tablet:grid-cols-2 laptop:grid-cols-3 gap-6">
            {(feed.data?.grid.slice(6) ?? []).map((g, i) => (
              <a key={i} href={g.url || g.slug} target="_blank" rel="noreferrer" className="card-pressable flex flex-col">
                {g.imageUrl && (
                  <div className="w-full aspect-[16/9]">
                    <img src={g.imageUrl} alt="" className="w-full h-full object-cover" loading="lazy" decoding="async" sizes="(max-width:600px) 100vw, (max-width:1024px) 50vw, 33vw" />
                  </div>
                )}
                <div className="p-4 flex-1 flex flex-col">
                  <h3 className="font-semibold leading-snug hover:underline">{g.title}</h3>
                  {g.summary && <p className="mt-1 text-sm text-slate-600">{g.summary}</p>}
                  <p className="mt-2 text-xs text-slate-500">{g.source} {g.publishedAt ? '• ' + new Date(g.publishedAt).toLocaleDateString() : ''}</p>
                </div>
              </a>
            ))}
          </div>
        )}
      </section>

      {/* Opinion rail */}
      {!feed.isLoading && (
        <section>
<div className="flex items-center justify-between mb-4">
            <h2 className="rail-title"><span className="rail-bar" /> Opinion</h2>
            <span className="text-sm text-slate-500">Analysis & perspectives</span>
          </div>
          <div className="grid tablet:grid-cols-2 gap-4 sm:gap-6">
            {(feed.data?.grid.slice(0, 4) ?? []).map((o, i) => (
              <a key={i} href={o.url || o.slug} target="_blank" rel="noreferrer" className="card flex gap-4 p-4">
                {o.imageUrl && <img src={o.imageUrl} alt="" className="w-28 h-28 object-cover rounded" loading="lazy" decoding="async" sizes="(max-width:600px) 100vw, (max-width:1024px) 50vw, 33vw" />}
                <div className="min-w-0">
<span className="badge-accent">Opinion</span>
                  <h3 className="mt-2 font-semibold leading-snug hover:underline">{o.title}</h3>
                  {o.source && <p className="mt-1 text-xs text-slate-500">{o.source}</p>}
                </div>
              </a>
            ))}
          </div>
        </section>
      )}

      {/* Features rail */}
      {!feed.isLoading && (
        <section>
<div className="flex items-center justify-between mb-4">
            <h2 className="rail-title"><span className="rail-bar" /> Features</h2>
            <span className="text-sm text-slate-500">In-depth reporting</span>
          </div>
          <div className="grid tablet:grid-cols-2 laptop:grid-cols-3 gap-6">
            {(feed.data?.grid.slice(4, 10) ?? []).map((f, i) => (
              <a key={i} href={f.url || f.slug} target="_blank" rel="noreferrer" className="group card-pressable flex flex-col">
                {f.imageUrl && (
                  <div className="w-full aspect-[16/9]">
                    <img src={f.imageUrl} alt="" className="w-full h-full object-cover group-hover:opacity-95 transition" loading="lazy" decoding="async" sizes="(max-width:600px) 100vw, (max-width:1024px) 50vw, 33vw" />
                  </div>
                )}
                <div className="p-4 flex-1 flex flex-col">
<span className="badge-accent">Feature</span>
                  <h3 className="mt-2 font-semibold leading-snug group-hover:underline">{f.title}</h3>
                  {f.summary && <p className="mt-1 text-sm text-slate-600">{f.summary}</p>}
                  <p className="mt-2 text-xs text-slate-500">{f.source} {f.publishedAt ? '• ' + new Date(f.publishedAt).toLocaleDateString() : ''}</p>
                </div>
              </a>
            ))}
          </div>
        </section>
      )}

      {/* World rail */}
      <section>
<div className="flex items-center justify-between mb-4">
          <h2 className="rail-title"><span className="rail-bar" /> World</h2>
          {world.data?.sourceType && <span className="text-xs text-slate-500">{world.data.sourceType}</span>}
        </div>
        {world.isLoading ? (
          <div className="grid tablet:grid-cols-2 laptop:grid-cols-3 gap-6 animate-pulse">
            {Array.from({ length: 6 }).map((_, i) => (<div key={i} className="h-40 bg-slate-200 rounded"/>))}
          </div>
        ) : (world.data?.items?.length ?? 0) === 0 ? (
          <p className="text-slate-600">No world stories right now.</p>
        ) : (
          <div className="grid tablet:grid-cols-2 laptop:grid-cols-3 gap-6">
            {world.data!.items.slice(0, 9).map((w, i) => (
              <a key={i} href={w.url || w.slug} target="_blank" rel="noreferrer" className="card-pressable flex flex-col">
                {w.imageUrl && (
                  <div className="w-full aspect-[16/9]">
                    <img src={w.imageUrl} alt="" className="w-full h-full object-cover" loading="lazy" decoding="async" sizes="(max-width:600px) 100vw, (max-width:1024px) 50vw, 33vw" />
                  </div>
                )}
                <div className="p-4 flex-1">
                  <h3 className="font-semibold leading-snug hover:underline">{w.title}</h3>
                  {w.summary && <p className="mt-1 text-sm text-slate-600">{w.summary}</p>}
                </div>
              </a>
            ))}
          </div>
        )}
      </section>

      {/* Sports rail */}
      <section>
<div className="flex items-center justify-between mb-4">
          <h2 className="rail-title"><span className="rail-bar" /> Sports</h2>
        </div>
        {sports.isLoading ? (
          <div className="grid tablet:grid-cols-2 laptop:grid-cols-3 gap-6 animate-pulse">
            {Array.from({ length: 6 }).map((_, i) => (<div key={i} className="h-40 bg-slate-200 rounded"/>))}
          </div>
        ) : (
          <div className="grid tablet:grid-cols-2 laptop:grid-cols-3 gap-6">
            {(sports.data?.grid ?? []).slice(0, 9).map((s, i) => (
              <a key={i} href={s.url || s.slug} target="_blank" rel="noreferrer" className="card-pressable flex flex-col">
                {s.imageUrl && (
                  <div className="w-full aspect-[16/9]">
                    <img src={s.imageUrl} alt="" className="w-full h-full object-cover" loading="lazy" decoding="async" sizes="(max-width:600px) 100vw, (max-width:1024px) 50vw, 33vw" />
                  </div>
                )}
                <div className="p-4 flex-1">
                  <h3 className="font-semibold leading-snug hover:underline">{s.title}</h3>
                  {s.summary && <p className="mt-1 text-sm text-slate-600">{s.summary}</p>}
                </div>
              </a>
            ))}
          </div>
        )}
      </section>

      {/* Tech rail */}
      <section>
<div className="flex items-center justify-between mb-4">
          <h2 className="rail-title"><span className="rail-bar" /> Tech</h2>
        </div>
        {tech.isLoading ? (
          <div className="grid tablet:grid-cols-2 laptop:grid-cols-3 gap-6 animate-pulse">
            {Array.from({ length: 6 }).map((_, i) => (<div key={i} className="h-40 bg-slate-200 rounded"/>))}
          </div>
        ) : (
          <div className="grid tablet:grid-cols-2 laptop:grid-cols-3 gap-6">
            {(tech.data?.grid ?? []).slice(0, 9).map((t, i) => (
              <a key={i} href={t.url || t.slug} target="_blank" rel="noreferrer" className="card-pressable flex flex-col">
                {t.imageUrl && (
                  <div className="w-full aspect-[16/9]">
                    <img src={t.imageUrl} alt="" className="w-full h-full object-cover" loading="lazy" decoding="async" sizes="(max-width:600px) 100vw, (max-width:1024px) 50vw, 33vw" />
                  </div>
                )}
                <div className="p-4 flex-1">
                  <h3 className="font-semibold leading-snug hover:underline">{t.title}</h3>
                  {t.summary && <p className="mt-1 text-sm text-slate-600">{t.summary}</p>}
                </div>
              </a>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
