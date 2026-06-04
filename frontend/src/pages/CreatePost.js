import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createPost } from '../services/api';
import toast from 'react-hot-toast';
import './PostEditor.css';

export default function CreatePost() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    title: '', content: '', excerpt: '', cover_image: '', tags: '', published: true
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = e => {
    const { name, value, type, checked } = e.target;
    setForm(f => ({ ...f, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      const tags = form.tags ? form.tags.split(',').map(t => t.trim()).filter(Boolean) : [];
      const { data } = await createPost({ ...form, tags });
      toast.success('Post published!');
      navigate(`/post/${data.slug}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create post');
    } finally { setLoading(false); }
  };

  return (
    <div className="post-editor-page">
      <div className="container-narrow">
        <div className="editor-header fade-up">
          <h1>Write a Story</h1>
          <p>Share your ideas with the world</p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form className="editor-form fade-up" onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Title *</label>
            <input className="form-input editor-title-input" name="title" value={form.title} onChange={handleChange} placeholder="Your story title..." required />
          </div>

          <div className="form-group">
            <label>Cover Image URL</label>
            <input className="form-input" name="cover_image" value={form.cover_image} onChange={handleChange} placeholder="https://..." />
            {form.cover_image && <img src={form.cover_image} alt="Preview" className="cover-preview" onError={e => e.target.style.display = 'none'} />}
          </div>

          <div className="form-group">
            <label>Content *</label>
            <textarea className="form-textarea editor-content" name="content" value={form.content} onChange={handleChange} placeholder="Write your story here... (supports line breaks)" required />
          </div>

          <div className="form-group">
            <label>Excerpt <span className="label-hint">(shown in previews)</span></label>
            <input className="form-input" name="excerpt" value={form.excerpt} onChange={handleChange} placeholder="Brief summary of your post..." />
          </div>

          <div className="form-group">
            <label>Tags <span className="label-hint">(comma separated)</span></label>
            <input className="form-input" name="tags" value={form.tags} onChange={handleChange} placeholder="technology, writing, culture..." />
          </div>

          <div className="editor-footer">
            <label className="toggle-label">
              <input type="checkbox" name="published" checked={form.published} onChange={handleChange} />
              <span className="toggle-switch" />
              <span>{form.published ? 'Publish immediately' : 'Save as draft'}</span>
            </label>
            <div className="editor-actions">
              <button type="button" className="btn btn-secondary" onClick={() => navigate(-1)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? 'Publishing...' : form.published ? '✦ Publish' : 'Save Draft'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
