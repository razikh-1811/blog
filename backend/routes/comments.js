const express = require('express');
const router = express.Router({ mergeParams: true });
const { getDb } = require('../models/db');
const { auth, optionalAuth } = require('../middleware/auth');

// Get comments for a post
router.get('/', optionalAuth, (req, res) => {
  const db = getDb();
  const post = db.prepare('SELECT id FROM posts WHERE slug = ?').get(req.params.slug);
  if (!post) return res.status(404).json({ message: 'Post not found' });

  const comments = db.prepare(`SELECT c.*, u.username, u.avatar
    FROM comments c JOIN users u ON c.author_id = u.id
    WHERE c.post_id = ? ORDER BY c.created_at ASC`).all(post.id);

  // Build nested structure
  const map = {};
  const roots = [];
  comments.forEach(c => { map[c.id] = { ...c, replies: [] }; });
  comments.forEach(c => {
    if (c.parent_id && map[c.parent_id]) {
      map[c.parent_id].replies.push(map[c.id]);
    } else {
      roots.push(map[c.id]);
    }
  });

  res.json(roots);
});

// Add comment
router.post('/', auth, (req, res) => {
  const { content, parent_id } = req.body;
  if (!content || !content.trim()) return res.status(400).json({ message: 'Content required' });

  const db = getDb();
  const post = db.prepare('SELECT id FROM posts WHERE slug = ?').get(req.params.slug);
  if (!post) return res.status(404).json({ message: 'Post not found' });

  const result = db.prepare('INSERT INTO comments (content, post_id, author_id, parent_id) VALUES (?, ?, ?, ?)')
    .run(content.trim(), post.id, req.user.id, parent_id || null);

  const comment = db.prepare('SELECT c.*, u.username, u.avatar FROM comments c JOIN users u ON c.author_id = u.id WHERE c.id = ?').get(result.lastInsertRowid);
  res.status(201).json({ ...comment, replies: [] });
});

// Edit comment
router.put('/:commentId', auth, (req, res) => {
  const { content } = req.body;
  if (!content || !content.trim()) return res.status(400).json({ message: 'Content required' });

  const db = getDb();
  const comment = db.prepare('SELECT * FROM comments WHERE id = ?').get(req.params.commentId);
  if (!comment) return res.status(404).json({ message: 'Comment not found' });
  if (comment.author_id !== req.user.id) return res.status(403).json({ message: 'Forbidden' });

  db.prepare('UPDATE comments SET content = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(content.trim(), comment.id);
  const updated = db.prepare('SELECT c.*, u.username, u.avatar FROM comments c JOIN users u ON c.author_id = u.id WHERE c.id = ?').get(comment.id);
  res.json(updated);
});

// Delete comment
router.delete('/:commentId', auth, (req, res) => {
  const db = getDb();
  const comment = db.prepare('SELECT * FROM comments WHERE id = ?').get(req.params.commentId);
  if (!comment) return res.status(404).json({ message: 'Comment not found' });
  if (comment.author_id !== req.user.id) return res.status(403).json({ message: 'Forbidden' });
  db.prepare('DELETE FROM comments WHERE id = ?').run(comment.id);
  res.json({ message: 'Comment deleted' });
});

module.exports = router;
