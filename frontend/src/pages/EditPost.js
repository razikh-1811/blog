import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getPost, updatePost } from '../services/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import './PostEditor.css';

export default function EditPost() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [form, setForm] = useState({ title: '', content: '', excerpt: '', cover_image: '', tags: '', published: true });
  const [slug, setSlug] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    // We need to fetch by id — we'll temporarily use getPosts approach with a workaround
    // Since we only have slug-based fetch, we'll store the slug after loading
    async function load() {
      try {
        // Get all posts by user to find the one with this id
        const res = await fetch(`/api/posts?author=${user?.username}&limit=100`, {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        });
        const data = await res.json();
        const post = data.posts?.find(p => String(p.id) === String(id));
        if (!post) { toast.error('Post not found'); navigate('/'); return; }
        if (post.author_id !== user?.id) { navigate('/'); return; }
        setSlug(post.slug);
        setForm({
          title: post.title, content: post.content,
          excerpt: post.excerpt || '', cover_image: post.cover_image || '',
          tags: post.tags?.join(', ') || '', published: !!post.published
        });
      } catch { navigate('/'); }
      finally { setLoading(false); }
    }
    if (user) load();
  }, [id, user, navigate]);

  const handleChange = e => {
    const { name, value, type, checked } = e.target;
    setForm(f => ({ ...f, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); setSaving(true);
    try {
      const tags = form.tags ? form.tags.split(',').map(t => t.trim()).filter(Boolean) : [];
      const { data } = await updatePost(id, { ...form, tags });
      toast.success('Post updated!');
      navigate(`/post/${data.slug || slug}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update');
    } finally { setSaving(false); }
  };

  if (loading) return <div className="loading-screen"><div className="spinner" /></div>;

  return (
    <div className="post-editor-page">
      <div className="container-narrow">
        <div className="editor-header fade-up">
          <h1>Edit Story</h1>
          <p>Refine your writing</p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form className="editor-form fade-up" onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Title *</label>
            <input className="form-input editor-title-input" name="title" value={form.title} onChange={handleChange} required />
          </div>
          <div className="form-group">
            <label>Cover Image URL</label>
            <input className="form-input" name="cover_image" value={form.cover_image} onChange={handleChange} placeholder="https://..." />
            {form.cover_image && <img src={form.cover_image} alt="Preview" className="cover-preview" onError={e => e.target.style.display = 'none'} />}
          </div>
          <div className="form-group">
            <label>Content *</label>
            <textarea className="form-textarea editor-content" name="content" value={form.content} onChange={handleChange} required />
          </div>
          <div className="form-group">
            <label>Excerpt</label>
            <input className="form-input" name="excerpt" value={form.excerpt} onChange={handleChange} />
          </div>
          <div className="form-group">
            <label>Tags <span className="label-hint">(comma separated)</span></label>
            <input className="form-input" name="tags" value={form.tags} onChange={handleChange} />
          </div>
          <div className="editor-footer">
            <label className="toggle-label">
              <input type="checkbox" name="published" checked={form.published} onChange={handleChange} />
              <span className="toggle-switch" />
              <span>{form.published ? 'Published' : 'Draft'}</span>
            </label>
            <div className="editor-actions">
              <button type="button" className="btn btn-secondary" onClick={() => navigate(-1)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save Changes'}</button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
