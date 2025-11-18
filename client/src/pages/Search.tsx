import { FormEvent, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';

type Item = { slug: string; title?: string; summary?: string };

export default function Search() {
  const [q, setQ] = useState('');
  const [term, setTerm] = useState('');

  const { data, isFetching } = useQuery({
    queryKey: ['search', term],
    queryFn: async () => {
      if (!term) return { items: [] as Item[], page: 1, total: 0 };
      const res = await api.get('/search', { params: { q: term } });
      return res.data as { items: Item[]; page: number; total: number };
    },
  });

  const handle = (e: FormEvent) => {
    e.preventDefault();
    setTerm(q.trim());
  };

  const items = data?.items ?? [];

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 space-y-6">
      <Helmet>
        <title>Search • Ujwala News</title>
      </Helmet>
      <h1 className="text-3xl font-semibold">Search</h1>
      <form onSubmit={handle} className="flex gap-2">
        <input value={q} onChange={e => setQ(e.target.value)} className="border px-3 py-2 flex-1" placeholder="Search articles..." />
        <button className="bg-accent text-black px-4 py-2">Search</button>
      </form>

      {isFetching ? (
        <div className="space-y-2">
          <div className="h-6 bg-slate-200 rounded w-2/3 animate-pulse" />
          <div className="h-6 bg-slate-200 rounded w-1/2 animate-pulse" />
          <div className="h-6 bg-slate-200 rounded w-3/4 animate-pulse" />
        </div>
      ) : term && items.length === 0 ? (
        <p className="text-slate-600">No results found for "{term}"</p>
      ) : (
        <ul className="space-y-4">
          {items.map((a, i) => (
            <li key={i} className="border rounded p-4">
              <h3 className="font-semibold mb-1">
                <Link to={`/article/${a.slug}`} className="hover:underline">{a.title}</Link>
              </h3>
              <p className="text-sm text-slate-600">{a.summary}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
