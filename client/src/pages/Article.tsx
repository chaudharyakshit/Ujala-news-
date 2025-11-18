import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { Helmet } from 'react-helmet-async';

type Article = { title?: string; content?: string; summary?: string; authorName?: string; publishedAt?: string; imageUrl?: string; tags?: string[] };
type RelatedItem = { slug: string; title?: string; summary?: string };

export default function Article() {
  const { slug } = useParams();
  const { data, isLoading } = useQuery<{ slug: string; article: Article | null }>({
    queryKey: ['article', slug],
    queryFn: async () => (await api.get(`/articles/${slug}`)).data,
    enabled: !!slug,
  });

  const article = data?.article;
  const related = useQuery<{ items: RelatedItem[] }>({
    queryKey: ['related', slug],
    queryFn: async () => (await api.get(`/related/${slug}`)).data,
    enabled: !!slug,
  });

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-4 py-4 md:py-6">
      <Helmet>
        <title>{article?.title ? `${article.title} • Ujwala News` : 'Ujwala News'}</title>
        {article?.summary && <meta name="description" content={article.summary} />}
      </Helmet>
      {isLoading && <p>Loading...</p>}
      {!isLoading && !article && (
        <p className="text-slate-600">Article not found.</p>
      )}
      {!!article && (
        <>
          {article.imageUrl && (
            <div className="w-full aspect-video md:h-80 md:aspect-auto rounded overflow-hidden mb-4">
              <img src={article.imageUrl} alt="" className="w-full h-full object-cover" />
            </div>
          )}
          <h1 className="text-3xl font-semibold mb-2 leading-tight">{article.title}</h1>
          <div className="text-sm text-slate-600 mb-6">
            {article.authorName && <span>By {article.authorName}</span>}
            {article.publishedAt && (
              <span> {article.authorName ? '• ' : ''}{new Date(article.publishedAt).toLocaleString()}</span>
            )}
          </div>
          <div className="prose max-w-none">
            <p>{article.content}</p>
          </div>

          {Array.isArray(article.tags) && article.tags.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-2">
              {article.tags.map((t, i) => (
                <span key={i} className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-sm">#{t}</span>
              ))}
            </div>
          )}

          {/* Author box */}
          <div className="mt-8 border rounded p-4 flex items-center gap-4">
            <div className="h-12 w-12 rounded-full bg-slate-200 flex items-center justify-center text-slate-600 font-semibold">
              {(article.authorName || 'U').slice(0,1)}
            </div>
            <div>
              <p className="font-semibold">{article.authorName || 'Ujwala Staff'}</p>
              <p className="text-sm text-slate-600">Ujwala News</p>
            </div>
          </div>

          {/* Share Bar */}
          <div className="mt-6 flex items-center gap-3 text-sm">
            <span className="text-slate-600">Share:</span>
            <a className="underline" href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(window.location.href)}&text=${encodeURIComponent(article.title || 'Ujwala News')}`} target="_blank" rel="noreferrer">Twitter/X</a>
            <a className="underline" href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(window.location.href)}`} target="_blank" rel="noreferrer">Facebook</a>
            <button className="underline" onClick={() => navigator.clipboard.writeText(window.location.href)}>Copy link</button>
          </div>

          <section className="mt-8 md:mt-10">
            <div className="flex items-center gap-2 mb-4">
              <span className="inline-block h-5 w-1 bg-primary rounded" />
              <h2 className="text-xl font-semibold">Related</h2>
            </div>
            {related.isLoading ? (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 animate-pulse">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="h-40 bg-slate-200 rounded" />
                ))}
              </div>
            ) : (related.data?.items?.length ?? 0) === 0 ? (
              <p className="text-slate-600">No related stories.</p>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                {related.data!.items.map((r, i) => (
                  <a key={i} href={`/article/${r.slug}`} className="border rounded-lg overflow-hidden hover:shadow transition-shadow flex flex-col">
                    {'imageUrl' in r && (r as any).imageUrl && (
                      <div className="w-full aspect-[16/9]">
                        <img src={(r as any).imageUrl} alt="" className="w-full h-full object-cover" loading="lazy" />
                      </div>
                    )}
                    <div className="p-3">
                      <h3 className="font-semibold leading-snug hover:underline">{r.title}</h3>
                      {'summary' in r && (r as any).summary && <p className="text-sm text-slate-600">{(r as any).summary}</p>}
                    </div>
                  </a>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
