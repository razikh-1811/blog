import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { getPosts, getTags } from '../services/api';
import PostCard from '../components/PostCard';
import './Home.css';

export default function Home() {
  const [posts, setPosts] = useState([]);
  const [tags, setTags] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [searchParams, setSearchParams] = useSearchParams();

  const tag = searchParams.get('tag') || '';
  const LIMIT = 9;

  const fetchPosts = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await getPosts({ page, limit: LIMIT, tag, search });
      setPosts(data.posts);
      setTotal(data.total);
    } catch {}
    finally { setLoading(false); }
  }, [page, tag, search]);

  useEffect(() => { fetchPosts(); }, [fetchPosts]);

  useEffect(() => {
    const { data: tagsData } = getTags().then(r => setTags(r.data)).catch(() => {});
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    setSearch(searchInput);
    setPage(1);
  };

  const clearFilters = () => {
    setSearch(''); setSearchInput('');
    setSearchParams({}); setPage(1);
  };

  const totalPages = Math.ceil(total / LIMIT);

  return (
    <div className="home">
      <section className="home-hero">
        <div className="container">
          <div className="hero-content">
            <div className="hero-eyebrow">✦ A space for thoughtful writing</div>
            <h1 className="hero-title">Inkwell</h1>
            <p className="hero-subtitle">Stories, ideas, and perspectives worth reading.</p>
            <form className="search-form" onSubmit={handleSearch}>
              <input
                type="text" placeholder="Search stories..."
                value={searchInput}
                onChange={e => setSearchInput(e.target.value)}
                className="search-input"
              />
              <button type="submit" className="btn btn-primary">Search</button>
            </form>
          </div>
        </div>
      </section>

      <div className="container">
        <div className="home-layout">
          <div className="posts-area">
            {(tag || search) && (
              <div className="filter-bar">
                {tag && <span className="filter-active">Tag: <strong>{tag}</strong></span>}
                {search && <span className="filter-active">Search: <strong>"{search}"</strong></span>}
                <button className="btn btn-secondary btn-sm" onClick={clearFilters}>Clear</button>
              </div>
            )}

            {loading ? (
              <div className="posts-loading">
                {[...Array(6)].map((_, i) => <div key={i} className="post-skeleton" />)}
              </div>
            ) : posts.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">✦</div>
                <h3>No stories yet</h3>
                <p>Be the first to share something.</p>
                <Link to="/create" className="btn btn-primary">Write a story</Link>
              </div>
            ) : (
              <>
                <div className="posts-grid">
                  {posts.map((post, i) => (
                    <PostCard key={post.id} post={post} featured={i === 0 && page === 1 && !tag && !search} />
                  ))}
                </div>
                {totalPages > 1 && (
                  <div className="pagination">
                    <button className="btn btn-secondary btn-sm" onClick={() => setPage(p => p - 1)} disabled={page === 1}>← Previous</button>
                    <span className="pagination-info">{page} / {totalPages}</span>
                    <button className="btn btn-secondary btn-sm" onClick={() => setPage(p => p + 1)} disabled={page >= totalPages}>Next →</button>
                  </div>
                )}
              </>
            )}
          </div>

          <aside className="sidebar">
            <div className="sidebar-section">
              <h3 className="sidebar-title">Popular Tags</h3>
              <div className="tag-cloud">
                {tags.map(t => (
                  <Link key={t.name} to={`/?tag=${t.name}`} className={`tag ${tag === t.name ? 'tag-active' : ''}`}>
                    {t.name} <span className="tag-count">{t.count}</span>
                  </Link>
                ))}
                {tags.length === 0 && <p className="sidebar-empty">No tags yet</p>}
              </div>
            </div>
            <div className="sidebar-section">
              <h3 className="sidebar-title">Quick Links</h3>
              <ul className="sidebar-links">
                <li><Link to="/create">✦ Write a story</Link></li>
                <li><Link to="/register">✦ Join the community</Link></li>
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
