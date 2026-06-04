import React, { useState } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { useAuth } from '../context/AuthContext';
import { editComment, deleteComment, addComment } from '../services/api';
import toast from 'react-hot-toast';
import './Comment.css';

export default function Comment({ comment, slug, onUpdate }) {
  const { user } = useAuth();
  const [editing, setEditing] = useState(false);
  const [editContent, setEditContent] = useState(comment.content);
  const [replying, setReplying] = useState(false);
  const [replyContent, setReplyContent] = useState('');
  const [loading, setLoading] = useState(false);

  const handleEdit = async () => {
    if (!editContent.trim()) return;
    setLoading(true);
    try {
      await editComment(slug, comment.id, { content: editContent });
      onUpdate();
      setEditing(false);
      toast.success('Comment updated');
    } catch { toast.error('Failed to update comment'); }
    finally { setLoading(false); }
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this comment?')) return;
    try {
      await deleteComment(slug, comment.id);
      onUpdate();
      toast.success('Comment deleted');
    } catch { toast.error('Failed to delete comment'); }
  };

  const handleReply = async () => {
    if (!replyContent.trim()) return;
    setLoading(true);
    try {
      await addComment(slug, { content: replyContent, parent_id: comment.id });
      onUpdate();
      setReplying(false);
      setReplyContent('');
      toast.success('Reply added');
    } catch { toast.error('Failed to add reply'); }
    finally { setLoading(false); }
  };

  const date = formatDistanceToNow(new Date(comment.created_at), { addSuffix: true });
  const isOwner = user?.id === comment.author_id;

  return (
    <div className="comment">
      <div className="comment__header">
        <div className="comment__author">
          <span className="comment__avatar">{comment.username[0].toUpperCase()}</span>
          <span className="comment__username">{comment.username}</span>
          <time className="comment__date">{date}</time>
          {comment.updated_at !== comment.created_at && <span className="comment__edited">(edited)</span>}
        </div>
        {isOwner && (
          <div className="comment__actions">
            <button className="comment__action-btn" onClick={() => setEditing(!editing)}>Edit</button>
            <button className="comment__action-btn comment__action-btn--danger" onClick={handleDelete}>Delete</button>
          </div>
        )}
      </div>

      {editing ? (
        <div className="comment__edit">
          <textarea className="form-textarea" value={editContent} onChange={e => setEditContent(e.target.value)} rows={3} />
          <div className="comment__edit-actions">
            <button className="btn btn-primary btn-sm" onClick={handleEdit} disabled={loading}>Save</button>
            <button className="btn btn-secondary btn-sm" onClick={() => setEditing(false)}>Cancel</button>
          </div>
        </div>
      ) : (
        <p className="comment__content">{comment.content}</p>
      )}

      {user && !editing && (
        <button className="comment__reply-btn" onClick={() => setReplying(!replying)}>
          {replying ? 'Cancel' : '↩ Reply'}
        </button>
      )}

      {replying && (
        <div className="comment__reply-form">
          <textarea className="form-textarea" placeholder={`Reply to ${comment.username}...`} value={replyContent} onChange={e => setReplyContent(e.target.value)} rows={3} />
          <button className="btn btn-primary btn-sm" onClick={handleReply} disabled={loading || !replyContent.trim()}>
            {loading ? 'Sending...' : 'Reply'}
          </button>
        </div>
      )}

      {comment.replies?.length > 0 && (
        <div className="comment__replies">
          {comment.replies.map(reply => (
            <Comment key={reply.id} comment={reply} slug={slug} onUpdate={onUpdate} />
          ))}
        </div>
      )}
    </div>
  );
}
