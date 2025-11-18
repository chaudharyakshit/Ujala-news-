import { Outlet, Link, NavLink, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from './lib/api';
import { useEffect, useRef, useState } from 'react';
import { getUser, logout, type AuthUser, fetchMe } from './lib/auth';
import { getToken } from './lib/auth';

export default function App() {
  const navigate = useNavigate();
  const { data } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => (await api.get('/categories')).data as { items: Array<{ name: string; slug: string }> },
  });
  const wxIcon = (code?: number) => {
    if (code == null) return '☁️';
    if ([0].includes(code)) return '☀️';
    if ([1, 2].includes(code)) return '🌤️';
    if ([3].includes(code)) return '☁️';
    if ([45, 48].includes(code)) return '🌫️';
    if ([51, 53, 55, 61, 63, 65].includes(code)) return '🌧️';
    if ([56, 57, 66, 67, 71, 73, 75, 77, 85, 86].includes(code)) return '🌨️';
    if ([80, 81, 82].includes(code)) return '🌦️';
    if ([95, 96, 99].includes(code)) return '⛈️';
    return '☁️';
  };
  const [city, setCity] = useState<string>(() => localStorage.getItem('weather:city') || 'Delhi NCR');
  useEffect(() => {
    try { localStorage.setItem('weather:city', city); } catch {}
  }, [city]);
  const weather = useQuery({
    queryKey: ['weather', 'strip', city],
    queryFn: async () => (await api.get('/weather', { params: { city } })).data as any,
  });
  // Client-side fallback using Open-Meteo if server route fails
  const weatherClient = useQuery({
    queryKey: ['weather', 'strip', 'fallback', 'delhi-ncr'],
    enabled: !!weather.error || !weather.data?.current,
    queryFn: async () => {
      // Geocode
      const g = await fetch('https://geocoding-api.open-meteo.com/v1/search?name=Delhi%20NCR&count=1&language=en&format=json');
      const gj = await g.json();
      const lat = gj?.results?.[0]?.latitude ?? 28.6139;
      const lon = gj?.results?.[0]?.longitude ?? 77.2090;
      // Weather
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&daily=weathercode,temperature_2m_max,temperature_2m_min&timezone=auto`;
      const r = await fetch(url);
      const data = await r.json();
      return { current: data.current_weather, daily: data.daily } as any;
    },
  });
  const [open, setOpen] = useState(false);
  const [me, setMe] = useState<AuthUser | null>(() => getUser());
  // Theme
  const getInitialTheme = () => {
    try {
      const t = localStorage.getItem('theme');
      if (t) return t === 'dark';
    } catch {}
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  };
  const [dark, setDark] = useState<boolean>(getInitialTheme);
  useEffect(() => {
    const root = document.documentElement;
    const body = document.body;
    if (dark) {
      root.classList.add('dark');
      body.classList.add('dark');
    } else {
      root.classList.remove('dark');
      body.classList.remove('dark');
    }
    try { localStorage.setItem('theme', dark ? 'dark' : 'light'); } catch {}
  }, [dark]);
  const [signOpen, setSignOpen] = useState(false);
  const signRefDesktop = useRef<HTMLDivElement | null>(null);
  const signRefMobile = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const sync = () => setMe(getUser());
    window.addEventListener('focus', sync);
    window.addEventListener('storage', sync);
    // outside click to close sign menu
    const onDocClick = (e: MouseEvent) => {
      const t = e.target as Node;
      const inDesktop = signRefDesktop.current?.contains(t);
      const inMobile = signRefMobile.current?.contains(t);
      if (!inDesktop && !inMobile) setSignOpen(false);
    };
    document.addEventListener('click', onDocClick);
    // try to restore session
    (async () => {
      if (getToken() && !getUser()) {
        const u = await fetchMe();
        if (u) setMe(u);
      }
    })();
    return () => {
      window.removeEventListener('focus', sync);
      window.removeEventListener('storage', sync);
      document.removeEventListener('click', onDocClick);
    };
  }, []);
  const feedTopics = useQuery({
    queryKey: ['feed', 'topics'],
    queryFn: async () => (await api.get('/feed')).data as { topics: string[] },
  });
  const feedHeadlines = useQuery({
    queryKey: ['feed', 'marquee'],
    queryFn: async () => (await api.get('/feed')).data as {
      sourceType?: 'live' | 'mock';
      hero?: { title?: string };
      sidebar?: Array<{ title?: string }>;
      grid?: Array<{ title?: string }>;
      topics?: string[];
    },
  });

  const [showTop, setShowTop] = useState(false);
  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 300);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/70 dark:bg-slate-900/80 supports-[backdrop-filter]:dark:bg-slate-900/70 border-b border-slate-200 dark:border-slate-800 shadow-sm">
        {/* Top strip */}
        <div className="bg-primary text-white">
          <div className="max-w-7xl mx-auto px-4 py-1 text-sm flex items-center gap-3">
            <div className="flex items-center gap-3">
              <span className="opacity-80">Ujwala News</span>
              <span className="hidden sm:inline opacity-60">Truth • Integrity • Since 1940</span>
            </div>
            <div className="ml-auto inline-flex items-center gap-2 sm:gap-3 shrink-0">
              {/* Weather badge */}
              <div className="inline-flex items-center gap-2 bg-white/10 px-2 py-0.5 rounded" aria-label="Weather">
                <span>{wxIcon((weather.data?.current ?? weatherClient.data?.current)?.weathercode)}</span>
                {weather.isLoading && !weatherClient.data ? (
                  <span className="opacity-80">{city}…</span>
                ) : (weather.data?.current || weatherClient.data?.current) ? (
                  <>
                    <span className="opacity-80 hidden sm:inline">{city}</span>
                    <span className="font-semibold">{Math.round((weather.data?.current?.temperature ?? weatherClient.data?.current?.temperature) || 0)}°C</span>
                    {(weather.data?.daily || weatherClient.data?.daily) && (
                      <span className="text-xs opacity-90">
                        H {Math.round((weather.data?.daily?.temperature_2m_max?.[0] ?? weatherClient.data?.daily?.temperature_2m_max?.[0]) || 0)} /
                        L {Math.round((weather.data?.daily?.temperature_2m_min?.[0] ?? weatherClient.data?.daily?.temperature_2m_min?.[0]) || 0)}
                      </span>
                    )}
                  </>
                ) : (weather.error || weatherClient.error) ? (
                  <span className="opacity-80">Weather unavailable</span>
                ) : (
                  <span className="opacity-80">—</span>
                )}
                <select value={city} onChange={e => setCity(e.target.value)} className="bg-transparent border border-white/20 rounded text-white text-xs px-1 py-0.5 max-w-[9rem] truncate">
                  <option className="text-black" value="Delhi NCR">Delhi NCR</option>
                  <option className="text-black" value="Mumbai">Mumbai</option>
                  <option className="text-black" value="Bengaluru">Bengaluru</option>
                  <option className="text-black" value="Kolkata">Kolkata</option>
                  <option className="text-black" value="Chennai">Chennai</option>
                </select>
              </div>
              {/* Live badge */}
              <Link to="/live" className="inline-flex items-center gap-2 bg-white text-primary px-2 py-0.5 rounded">
                <span className="inline-block h-2 w-2 rounded-full bg-red-600 animate-pulse" />
                <span className="text-xs font-semibold tracking-wide">LIVE</span>
              </Link>
            </div>
          </div>
        </div>
        <div className="site-container md:px-6 py-2 md:py-3 flex items-center gap-2 sm:gap-3 md:gap-4 lg:gap-6">
          <Link to="/" className="flex items-center gap-2 shrink-0" aria-label="Ujwala News Home">
            <img src="/ujala-logo.svg" alt="Ujwala News" className="h-12 tablet:h-14 laptop:h-16 desktop:h-20 ultra:h-24 w-auto" loading="eager" fetchPriority="high" />
          </Link>
          <nav className="hidden laptop:flex flex-1 min-w-0 gap-1 items-center overflow-x-auto whitespace-nowrap no-scrollbar">
            <NavLink to="/" className={({isActive}) => 'nav-link ' + (isActive ? 'nav-link--active' : '')}>Home</NavLink>
            {([
              { name: 'World', slug: 'world' },
              { name: 'India', slug: 'india' },
              { name: 'Business', slug: 'business' },
              { name: 'Sports', slug: 'sports' },
              { name: 'Tech', slug: 'technology' },
              { name: 'Health', slug: 'health' },
              { name: 'Science', slug: 'science' },
              { name: 'Entertainment', slug: 'entertainment' },
              ...((data?.items ?? []).filter(c => !['world','india','business','sports','technology','health','science','entertainment'].includes(c.slug)))
            ]).map((c) => (
              <NavLink key={c.slug} to={`/category/${c.slug}`} className={({isActive}) => 'nav-link ' + (isActive ? 'nav-link--active' : '')}>{c.name}</NavLink>
            ))}
          </nav>
          <div className="ml-auto hidden md:flex items-center gap-2 shrink-0">
            <button
              type="button"
              aria-label="Toggle theme"
              onClick={() => setDark(v => !v)}
              className="inline-flex items-center gap-2 px-2 md:px-3 py-2 border rounded hover:bg-slate-50 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
            >
              {dark ? (
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4"><path d="M21.752 15.002A9.718 9.718 0 0 1 12 21.75 9.75 9.75 0 0 1 9 2.25a.75.75 0 0 1 .832 1.07 8.25 8.25 0 1 0 10.848 10.848.75.75 0 0 1 1.072.834Z"/></svg>
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4"><path d="M12 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12ZM12 1.5a.75.75 0 0 1 .75.75v1.5a.75.75 0 0 1-1.5 0V2.25A.75.75 0 0 1 12 1.5Zm0 18a.75.75 0 0 1 .75.75v1.5a.75.75 0 0 1-1.5 0v-1.5a.75.75 0 0 1 .75-.75Zm10.5-7.5a.75.75 0 0 1-.75.75h-1.5a.75.75 0 0 1 0-1.5h1.5a.75.75 0 0 1 .75.75ZM3.75 12a.75.75 0 0 1-.75.75H1.5a.75.75 0 0 1 0-1.5h1.5a.75.75 0 0 1 .75.75ZM18.22 5.78a.75.75 0 0 1 0-1.06l1.06-1.06a.75.75 0 1 1 1.06 1.06L19.28 5.78a.75.75 0 0 1-1.06 0ZM3.66 20.34a.75.75 0 0 1 0-1.06l1.06-1.06a.75.75 0 0 1 1.06 1.06L4.72 20.34a.75.75 0 0 1-1.06 0ZM5.78 4.72a.75.75 0 0 1-1.06 0L3.66 3.66A.75.75 0 0 1 4.72 2.6l1.06 1.06a.75.75 0 0 1 0 1.06ZM20.34 20.34a.75.75 0 1 1-1.06-1.06l1.06-1.06a.75.75 0 1 1 1.06 1.06l-1.06 1.06Z"/></svg>
              )}
              <span className="hidden sm:inline">{dark ? 'Dark' : 'Light'}</span>
            </button>
            <NavLink to="/search" aria-label="Search" className={({isActive}) => 'inline-flex items-center gap-2 px-2 md:px-3 py-2 border rounded hover:bg-slate-50 dark:hover:bg-slate-800 ' + (isActive ? 'border-accent text-slate-900 dark:text-white' : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200')}>
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
                <path fillRule="evenodd" d="M10.5 3a7.5 7.5 0 1 1 0 15 7.5 7.5 0 0 1 0-15Zm0 1.5a6 6 0 1 0 0 12 6 6 0 0 0 0-12Zm8.28 12.78a.75.75 0 0 1 0 1.06l-2.25 2.25a.75.75 0 1 1-1.06-1.06l2.25-2.25a.75.75 0 0 1 1.06 0Z" clipRule="evenodd" />
              </svg>
              <span className="hidden sm:inline">Search</span>
            </NavLink>
            {!me && (
              <div className="relative" ref={signRefDesktop}>
                <button onClick={()=>setSignOpen(v=>!v)} className="inline-flex items-center gap-1 px-3 py-2 rounded border border-slate-200 text-slate-700 hover:bg-slate-50 shadow-sm">
                  <span>Sign</span>
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4 opacity-70"><path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.122l3.71-3.89a.75.75 0 111.08 1.04l-4.244 4.45a.75.75 0 01-1.08 0L5.25 8.27a.75.75 0 01-.02-1.06z" clipRule="evenodd" /></svg>
                </button>
                {signOpen && (
                  <div className="absolute right-0 mt-2 w-44 bg-white border border-slate-200 rounded-lg shadow-lg z-50 overflow-hidden">
                    <button type="button" onClick={()=>{ setSignOpen(false); navigate('/signin'); }} className="w-full text-left px-3 py-2 hover:bg-slate-50">Sign in</button>
                    <button type="button" onClick={()=>{ setSignOpen(false); navigate('/signup'); }} className="w-full text-left px-3 py-2 hover:bg-slate-50">Sign up</button>
                  </div>
                )}
              </div>
            )}
            {!!me && (
              <div className="flex items-center gap-2">
                {me.role === 'admin' && (
                  <NavLink to="/admin" className={({isActive}) => 'px-3 py-2 rounded border hover:bg-slate-50 ' + (isActive ? 'border-accent text-accent' : 'border-slate-200 text-slate-700')}>Admin</NavLink>
                )}
                <button onClick={() => { logout(); setMe(null); }} className="px-3 py-2 rounded border border-slate-200 text-slate-700 hover:bg-slate-50">Logout</button>
              </div>
            )}
          </div>
          {/* XS actions: icon-only search + menu + clear sign entry */}
          <div className="md:hidden ml-auto flex items-center gap-2 shrink-0">
            <button
              type="button"
              aria-label="Toggle theme"
              onClick={() => setDark(v => !v)}
              className="inline-flex items-center justify-center h-9 w-9 border rounded border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
            >
              {dark ? (
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4"><path d="M21.752 15.002A9.718 9.718 0 0 1 12 21.75 9.75 9.75 0 0 1 9 2.25a.75.75 0 0 1 .832 1.07 8.25 8.25 0 1 0 10.848 10.848.75.75 0 0 1 1.072.834Z"/></svg>
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4"><path d="M12 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12Z"/></svg>
              )}
            </button>
            <Link to="/search" aria-label="Search" className="inline-flex items-center justify-center h-9 w-9 border rounded border-slate-200 dark:border-slate-700">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
                <path fillRule="evenodd" d="M10.5 3a7.5 7.5 0 1 1 0 15 7.5 7.5 0 0 1 0-15Zm0 1.5a6 6 0 1 0 0 12 6 6 0 0 0 0-12Zm8.28 12.78a.75.75 0 0 1 0 1.06l-2.25 2.25a.75.75 0 1 1-1.06-1.06l2.25-2.25a.75.75 0 0 1 1.06 0Z" clipRule="evenodd" />
              </svg>
            </Link>
            {!me && (
              <div className="relative" ref={signRefMobile}>
                <button onClick={()=>setSignOpen(v=>!v)} aria-label="Sign in" className="inline-flex items-center justify-center h-9 px-3 border rounded shadow-sm shrink-0">Sign in
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="ml-1 h-4 w-4 opacity-70"><path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.122l3.71-3.89a.75.75 0 111.08 1.04l-4.244 4.45a.75.75 0 01-1.08 0L5.25 8.27a.75.75 0 01-.02-1.06z" clipRule="evenodd" /></svg>
                </button>
                {signOpen && (
                  <div className="absolute right-0 mt-2 w-44 bg-white border border-slate-200 rounded-lg shadow-lg z-50 overflow-hidden">
                    <button type="button" onClick={()=>{ setSignOpen(false); navigate('/signin'); }} className="w-full text-left px-3 py-2 hover:bg-slate-50">Sign in</button>
                    <button type="button" onClick={()=>{ setSignOpen(false); navigate('/signup'); }} className="w-full text-left px-3 py-2 hover:bg-slate-50">Sign up</button>
                  </div>
                )}
              </div>
            )}
            <button className="border px-3 py-2 rounded shrink-0" onClick={() => setOpen(v => !v)} aria-label="Open menu">Menu</button>
          </div>
        </div>
        {/* Tablet category scroller */}
        <div className="tablet:block laptop:hidden border-t">
          <div className="max-w-7xl mx-auto px-4 py-2 overflow-x-auto whitespace-nowrap no-scrollbar flex gap-2">
            <NavLink to="/" className={({isActive}) => 'chip ' + (isActive ? 'chip--active' : '')}>Home</NavLink>
            {(data?.items ?? []).map(c => (
              <NavLink key={c.slug} to={`/category/${c.slug}`} className={({isActive}) => 'chip ' + (isActive ? 'chip--active' : '')}>{c.name}</NavLink>
            ))}
          </div>
        </div>
        {/* Headlines marquee (uses live titles when available) */}
        <div className="border-t bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 text-white">
          <div className="max-w-7xl mx-auto px-4 py-0.5 md:py-1 marquee overflow-hidden">
            {(() => {
              const live = feedHeadlines.data?.sourceType === 'live';
              const titles = [] as string[];
              if (live) {
                if (feedHeadlines.data?.hero?.title) titles.push(feedHeadlines.data.hero.title);
                (feedHeadlines.data?.sidebar ?? []).forEach(i => i.title && titles.push(i.title));
                (feedHeadlines.data?.grid ?? []).slice(0, 10).forEach(i => i.title && titles.push(i.title));
              }
              const contentArr = (live && titles.length > 0)
                ? titles
                : (feedTopics.data?.topics ?? ['Headlines', 'Breaking', 'Top Stories']);
              const content = contentArr.join('   •   ');
              return (
                <div className="marquee-track text-xs md:text-sm py-0.5 md:py-1">
                  <span className="font-semibold mr-4">Headlines:</span>
                  <span className="opacity-95 mr-10">{content}</span>
                  {/* duplicate for seamless loop */}
                  <span className="font-semibold mr-4">Headlines:</span>
                  <span className="opacity-95">{content}</span>
                </div>
              );
            })()}
          </div>
        </div>
        {/* Mobile dropdown */}
        {open && (
          <div className="md:hidden border-t bg-white">
            <div className="px-4 py-2 flex flex-col">
              <NavLink to="/" className={({isActive}) => 'py-2 ' + (isActive ? 'text-accent' : '')}>Home</NavLink>
              {(data?.items ?? [
                { name: 'World', slug: 'world' },
                { name: 'India', slug: 'india' },
              ]).map((c) => (
                <NavLink key={c.slug} to={`/category/${c.slug}`} className={({isActive}) => 'py-2 ' + (isActive ? 'text-accent' : '')}>{c.name}</NavLink>
              ))}
              <NavLink to="/search" className={({isActive}) => 'py-2 ' + (isActive ? 'text-accent' : '')}>Search</NavLink>
              {!me && (
                <>
                  <div className="h-px bg-slate-200 my-2" />
                  <NavLink to="/signin" className={({isActive}) => 'py-2 ' + (isActive ? 'text-accent' : '')}>Sign in</NavLink>
                  <NavLink to="/signup" className={({isActive}) => 'py-2 ' + (isActive ? 'text-accent' : '')}>Sign up</NavLink>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      {/* Gradient divider above footer */}
      <div className="h-1 bg-gradient-to-r from-sky-600 via-indigo-600 to-rose-600" />
      <footer className="border-t">
        <div className="max-w-7xl mx-auto px-4 py-8 text-sm text-slate-600 flex flex-col sm:flex-row gap-4 sm:gap-2 justify-between">
          <p>© {new Date().getFullYear()} Ujwala News. All rights reserved.</p>
          <nav className="flex flex-wrap gap-4">
            <NavLink to="/about" className={({isActive}) => isActive ? 'text-accent' : ''}>About</NavLink>
            <NavLink to="/contact" className={({isActive}) => isActive ? 'text-accent' : ''}>Contact</NavLink>
          </nav>
        </div>
      </footer>

      {/* Back to top pointer */}
      {showTop && (
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="fixed bottom-6 right-6 h-12 w-12 rounded-full bg-primary text-white shadow-lg hover:opacity-90 flex items-center justify-center"
          aria-label="Back to top"
        >
          ↑
        </button>
      )}
    </div>
  );
}
