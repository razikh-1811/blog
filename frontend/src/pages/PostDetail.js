import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { formatDistanceToNow, format } from 'date-fns';
import { getPost, deletePost, likePost, getComments, addComment } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Comment from '../components/Comment';
import toast from 'react-hot-toast';
import './PostDetail.css';

export default function PostDetail() {
  const { slug } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [post, setPost] = useState(null);
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newComment, setNewComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);

  const fetchPost = useCallback(async () => {
    try {
      const { data } = await getPost(slug);
      setPost(data); setLiked(data.liked); setLikeCount(data.like_count);
    } catch { navigate('/'); }
    finally { setLoading(false); }
  }, [slug, navigate]);

  const fetchComments = useCallback(async () => {
    try {
      const { data } = await getComments(slug);
      setComments(data);
    } catch {}
  }, [slug]);

  useEffect(() => { fetchPost(); fetchComments(); }, [fetchPost, fetchComments]);

  const handleDelete = async () => {
    if (!window.confirm('Delete this post?')) return;
    try {
      await deletePost(post.id);
      toast.success('Post deleted');
      navigate('/');
    } catch { toast.error('Failed to delete post'); }
  };

  const handleLike = async () => {
    if (!user) { toast('Sign in to like posts'); return; }
    try {
      const { data } = await likePost(post.id);
      setLiked(data.liked);
      setLikeCount(c => data.liked ? c + 1 : c - 1);
    } catch {}
  };

  const handleComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    setSubmitting(true);
    try {
      await addComment(slug, { content: newComment });
      setNewComment('');
      fetchComments();
      toast.success('Comment added!');
    } catch { toast.error('Failed to add comment'); }
    finally { setSubmitting(false); }
  };

  if (loading) return <div className="loading-screen"><div className="spinner" /></div>;
  if (!post) return null;

  const isAuthor = user?.id === post.author_id;

  return (
    <div className="post-detail">
      <article className="container-narrow">
        {post.cover_image && (
          <div className="post-cover fade-in">
            <img src={post.cover_image} alt={post.title} />
          </div>
        )}

        <header className="post-header fade-up">
          <div className="post-tags">
            {post.tags?.map(tag => <Link key={tag} to={`/?tag=${tag}`} className="tag">{tag}</Link>)}
          </div>
          <h1 className="post-title">{post.title}</h1>
          <div className="post-meta">
            <div className="post-author">
              <span className="author-avatar">{post.username[0].toUpperCase()}</span>
              <div>
                <div className="author-name">{post.username}</div>
                {post.author_bio && <div className="author-bio-text">{post.author_bio}</div>}
              </div>
            </div>
            <div className="post-meta-right">
              <time>{format(new Date(post.created_at), 'MMMM d, yyyy')}</time>
              <span>·</span>
              <span>{post.views} views</span>
            </div>
          </div>
        </header>

        <div className="post-content fade-in" dangerouslySetInnerHTML={{ __html: post.content.replace(/\n/g, '<br/>') }} />

        <div className="post-actions">
          <button className={`like-btn ${liked ? 'liked' : ''}`} onClick={handleLike}>
            {liked ? '♥' : '♡'} {likeCount}
          </button>
          <span className="post-action-label">◎ {post.comment_count} comments</span>
          {isAuthor && (
            <div className="post-author-actions">
              <Link to={`/edit/${post.id}`} className="btn btn-secondary btn-sm">Edit</Link>
              <button className="btn btn-danger btn-sm" onClick={handleDelete}>Delete</button>
            </div>
          )}
        </div>

        <hr className="divider" />

        <section className="comments-section">
          <h2 className="comments-title">Discussion <span>({comments.length})</span></h2>

          {user ? (
            <form className="comment-form" onSubmit={handleComment}>
              <div className="comment-form-header">
                <span className="author-avatar">{user.username[0].toUpperCase()}</span>
                <span className="comment-form-user">{user.username}</span>
              </div>
              <textarea
                className="form-textarea"
                placeholder="Share your thoughts..."
                value={newComment}
                onChange={e => setNewComment(e.target.value)}
                rows={4}
              />
              <button className="btn btn-primary" type="submit" disabled={submitting || !newComment.trim()}>
                {submitting ? 'Posting...' : 'Post Comment'}
              </button>
            </form>
          ) : (
            <div className="comment-login-prompt">
              <Link to="/login" className="btn btn-primary">Sign in to comment</Link>
            </div>
          )}

          <div className="comments-list">
            {comments.length === 0 ? (
              <p className="comments-empty">No comments yet. Be the first!</p>
            ) : (
              comments.map(comment => (
                <Comment key={comment.id} comment={comment} slug={slug} onUpdate={fetchComments} />
              ))
            )}
          </div>
        </section>
      </article>
    </div>
  );
}
