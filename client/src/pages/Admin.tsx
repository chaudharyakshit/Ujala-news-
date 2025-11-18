import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getUser } from '../lib/auth';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';

type AdminArticle = {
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

export default function Admin() {
  const nav = useNavigate();
  useEffect(() => {
    const u = getUser();
    if (!u || u.role !== 'admin') nav('/signin?role=admin');
  }, [nav]);

  const qc = useQueryClient();
  const articles = useQuery({
    queryKey: ['admin','articles'],
    queryFn: async () => (await api.get('/admin/articles')).data as { items: AdminArticle[] },
  });
  const categories = useQuery({
    queryKey: ['categories','list'],
    queryFn: async () => (await api.get('/categories')).data as { items: Array<{ name: string; slug: string }> },
  });

  const del = useMutation({
    mutationFn: async (id: string) => (await api.delete(`/admin/articles/${id}`)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin','articles'] }),
  });

  // Form state
  const [form, setForm] = useState({
    title: '',
    slug: '',
    summary: '',
    content: '',
    coverImageUrl: '',
    authorName: '',
    categorySlug: '',
    isFeatured: false,
    status: 'draft' as 'draft'|'published'|'scheduled',
    publishedAt: '',
  });
  const canSubmit = useMemo(() => {
    return !!(form.title && form.slug && form.summary && form.content && form.authorName && form.categorySlug);
  }, [form]);

  const create = useMutation({
    mutationFn: async () => (await api.post('/admin/articles', form)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin','articles'] });
      setForm({ title:'', slug:'', summary:'', content:'', coverImageUrl:'', authorName:'', categorySlug:'', isFeatured:false, status:'draft', publishedAt:'' });
    },
  });

  // Edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({
    title: '',
    slug: '',
    summary: '',
    content: '',
    coverImageUrl: '',
    authorName: '',
    categorySlug: '',
    isFeatured: false,
    status: 'draft' as 'draft'|'published'|'scheduled',
    publishedAt: '',
  });
  const update = useMutation({
    mutationFn: async () => {
      if (!editingId) return;
      return (await api.patch(`/admin/articles/${editingId}` as const, editForm)).data;
    },
    onSuccess: () => {
      setEditingId(null);
      qc.invalidateQueries({ queryKey: ['admin','articles'] });
    },
  });

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-4 py-8">
      <h1 className="text-3xl font-semibold">Admin Panel</h1>
      <p className="text-slate-600 mt-2">Create and manage articles without code.</p>

      <section className="mt-6 border rounded-lg p-4">
        <h2 className="text-xl font-semibold mb-3">Add Article</h2>
        <div className="grid md:grid-cols-2 gap-4 sm:gap-6">
          <div>
            <label className="block text-sm mb-1">Title</label>
            <input className="w-full h-11 border rounded px-3" value={form.title} onChange={e=>setForm(f=>({...f,title:e.target.value}))} />
          </div>
          <div>
            <label className="block text-sm mb-1">Slug</label>
            <input className="w-full h-11 border rounded px-3" value={form.slug} onChange={e=>setForm(f=>({...f,slug:e.target.value}))} />
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm mb-1">Summary</label>
            <input className="w-full h-11 border rounded px-3" value={form.summary} onChange={e=>setForm(f=>({...f,summary:e.target.value}))} />
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm mb-1">Content</label>
            <textarea className="w-full border rounded px-3 py-2 h-40" value={form.content} onChange={e=>setForm(f=>({...f,content:e.target.value}))} />
          </div>
          <div>
            <label className="block text-sm mb-1">Cover Image URL</label>
            <input className="w-full h-11 border rounded px-3" value={form.coverImageUrl} onChange={e=>setForm(f=>({...f,coverImageUrl:e.target.value}))} />
          </div>
          <div>
            <label className="block text-sm mb-1">Author Name</label>
            <input className="w-full h-11 border rounded px-3" value={form.authorName} onChange={e=>setForm(f=>({...f,authorName:e.target.value}))} />
          </div>
          <div>
            <label className="block text-sm mb-1">Category</label>
            <select className="w-full h-11 border rounded px-3" value={form.categorySlug} onChange={e=>setForm(f=>({...f,categorySlug:e.target.value}))}>
              <option value="">Select category</option>
              {(categories.data?.items ?? []).map(c => (
                <option key={c.slug} value={c.slug}>{c.name}</option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-3">
            <label className="inline-flex items-center gap-2"><input type="checkbox" checked={form.isFeatured} onChange={e=>setForm(f=>({...f,isFeatured:e.target.checked}))} /> Featured</label>
            <label className="inline-flex items-center gap-2">
              <span>Status</span>
              <select className="border rounded px-2 py-1 h-9" value={form.status} onChange={e=>setForm(f=>({...f,status:e.target.value as any}))}>
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="scheduled">Scheduled</option>
              </select>
            </label>
          </div>
          <div>
            <label className="block text-sm mb-1">Publish At (optional)</label>
            <input type="datetime-local" className="w-full h-11 border rounded px-3" value={form.publishedAt} onChange={e=>setForm(f=>({...f,publishedAt:e.target.value}))} />
          </div>
        </div>
        <div className="mt-4">
          <button disabled={!canSubmit || create.isPending} onClick={()=>create.mutate()} className="px-4 h-11 rounded bg-primary text-white disabled:opacity-50">{create.isPending ? 'Saving…' : 'Create Article'}</button>
          {create.isError && <span className="ml-3 text-red-600 text-sm">Create failed</span>}
          {create.isSuccess && <span className="ml-3 text-green-700 text-sm">Saved</span>}
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-semibold mb-3">Recent Articles</h2>
        {articles.isLoading ? (
          <p>Loading…</p>
        ) : (
          <div className="overflow-x-auto border rounded">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 text-left">
                <tr>
                  <th className="px-2 py-1.5 sm:px-3 sm:py-2">Title</th>
                  <th className="px-2 py-1.5 sm:px-3 sm:py-2">Slug</th>
                  <th className="px-2 py-1.5 sm:px-3 sm:py-2">Category</th>
                  <th className="px-2 py-1.5 sm:px-3 sm:py-2">Status</th>
                  <th className="px-2 py-1.5 sm:px-3 sm:py-2">Actions</th>
                </tr>
              </thead>
              <tbody>
                {(articles.data?.items ?? []).map(a => (
                  <tr key={a._id} className="border-t">
                    <td className="px-2 py-1.5 sm:px-3 sm:py-2 max-w-[24rem] truncate">{a.title}</td>
                    <td className="px-2 py-1.5 sm:px-3 sm:py-2">{a.slug}</td>
                    <td className="px-2 py-1.5 sm:px-3 sm:py-2">{typeof a.category === 'string' ? a.category : (a.category?.slug || '')}</td>
                    <td className="px-2 py-1.5 sm:px-3 sm:py-2">{a.status || 'draft'}</td>
                    <td className="px-2 py-1.5 sm:px-3 sm:py-2">
                      <button
                        className="text-blue-700 hover:underline mr-3"
                        onClick={() => {
                          setEditingId(a._id);
                          setEditForm({
                            title: a.title || '',
                            slug: a.slug || '',
                            summary: a.summary || '',
                            content: a.content || '',
                            coverImageUrl: a.coverImage?.url || '',
                            authorName: typeof a.author === 'string' ? a.author : (a.author?.name || ''),
                            categorySlug: typeof a.category === 'string' ? a.category : (a.category?.slug || ''),
                            isFeatured: !!a.isFeatured,
                            status: (a.status || 'draft') as any,
                            publishedAt: a.publishedAt ? new Date(a.publishedAt).toISOString().slice(0,16) : '',
                          });
                        }}
                      >
                        Edit
                      </button>
                      <button disabled={del.isPending} onClick={()=>del.mutate(a._id)} className="text-red-600 hover:underline disabled:opacity-50">Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      {/* Edit Modal */}
      {editingId && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-white rounded-lg shadow-lg p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-lg font-semibold">Edit Article</h3>
              <button className="text-slate-600" onClick={()=>setEditingId(null)}>✕</button>
            </div>
            <div className="grid md:grid-cols-2 gap-4 sm:gap-6">
              <div>
                <label className="block text-sm mb-1">Title</label>
                <input className="w-full h-11 border rounded px-3" value={editForm.title} onChange={e=>setEditForm(f=>({...f,title:e.target.value}))} />
              </div>
              <div>
                <label className="block text-sm mb-1">Slug</label>
                <input className="w-full h-11 border rounded px-3" value={editForm.slug} onChange={e=>setEditForm(f=>({...f,slug:e.target.value}))} />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm mb-1">Summary</label>
                <input className="w-full h-11 border rounded px-3" value={editForm.summary} onChange={e=>setEditForm(f=>({...f,summary:e.target.value}))} />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm mb-1">Content</label>
                <textarea className="w-full border rounded px-3 py-2 h-40" value={editForm.content} onChange={e=>setEditForm(f=>({...f,content:e.target.value}))} />
              </div>
              <div>
                <label className="block text-sm mb-1">Cover Image URL</label>
                <input className="w-full h-11 border rounded px-3" value={editForm.coverImageUrl} onChange={e=>setEditForm(f=>({...f,coverImageUrl:e.target.value}))} />
              </div>
              <div>
                <label className="block text-sm mb-1">Author Name</label>
                <input className="w-full h-11 border rounded px-3" value={editForm.authorName} onChange={e=>setEditForm(f=>({...f,authorName:e.target.value}))} />
              </div>
              <div>
                <label className="block text-sm mb-1">Category</label>
                <select className="w-full h-11 border rounded px-3" value={editForm.categorySlug} onChange={e=>setEditForm(f=>({...f,categorySlug:e.target.value}))}>
                  <option value="">Select category</option>
                  {(categories.data?.items ?? []).map(c => (
                    <option key={c.slug} value={c.slug}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-3">
                <label className="inline-flex items-center gap-2"><input type="checkbox" checked={editForm.isFeatured} onChange={e=>setEditForm(f=>({...f,isFeatured:e.target.checked}))} /> Featured</label>
                <label className="inline-flex items-center gap-2">
                  <span>Status</span>
                  <select className="border rounded px-2 py-1 h-9" value={editForm.status} onChange={e=>setEditForm(f=>({...f,status:e.target.value as any}))}>
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                    <option value="scheduled">Scheduled</option>
                  </select>
                </label>
              </div>
              <div>
                <label className="block text-sm mb-1">Publish At (optional)</label>
                <input type="datetime-local" className="w-full h-11 border rounded px-3" value={editForm.publishedAt} onChange={e=>setEditForm(f=>({...f,publishedAt:e.target.value}))} />
              </div>
            </div>
            <div className="mt-4 flex items-center gap-2">
              <button disabled={update.isPending} onClick={()=>update.mutate()} className="px-4 h-11 rounded bg-primary text-white disabled:opacity-50">{update.isPending ? 'Saving…' : 'Save changes'}</button>
              <button onClick={()=>setEditingId(null)} className="px-4 h-11 rounded border">Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
