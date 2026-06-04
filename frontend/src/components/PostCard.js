import React from 'react';
import { Link } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import './PostCard.css';

export default function PostCard({ post, featured = false }) {
  const date = formatDistanceToNow(new Date(post.created_at), { addSuffix: true });

  return (
    <article className={`post-card fade-up ${featured ? 'post-card--featured' : ''}`}>
      {post.cover_image && (
        <Link to={`/post/${post.slug}`} className="post-card__image-wrap">
          <img src={post.cover_image} alt={post.title} className="post-card__image" loading="lazy" />
        </Link>
      )}
      <div className="post-card__body">
        <div className="post-card__meta">
          <span className="post-card__author">
            <span className="author-initial">{post.username[0].toUpperCase()}</span>
            {post.username}
          </span>
          <span className="post-card__dot">·</span>
          <time className="post-card__date">{date}</time>
        </div>

        <Link to={`/post/${post.slug}`} className="post-card__title-link">
          <h2 className="post-card__title">{post.title}</h2>
        </Link>

        {post.excerpt && <p className="post-card__excerpt">{post.excerpt}</p>}

        <div className="post-card__footer">
          <div className="post-card__tags">
            {post.tags?.slice(0, 3).map(tag => (
              <Link key={tag} to={`/?tag=${tag}`} className="tag">{tag}</Link>
            ))}
          </div>
          <div className="post-card__stats">
            <span>♥ {post.like_count || 0}</span>
            <span>◎ {post.comment_count || 0}</span>
            {post.views > 0 && <span>◈ {post.views}</span>}
          </div>
        </div>
      </div>
    </article>
  );
}
