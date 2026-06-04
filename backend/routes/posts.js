const express = require('express');
const router = express.Router();
const { getDb } = require('../models/db');
const { auth, optionalAuth } = require('../middleware/auth');

function slugify(text) {
  return text.toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-').trim() + '-' + Date.now();
}

function getPostTags(db, postId) {
  return db.prepare('SELECT t.name FROM tags t JOIN post_tags pt ON t.id = pt.tag_id WHERE pt.post_id = ?').all(postId).map(r => r.name);
}

function setPostTags(db, postId, tags) {
  db.prepare('DELETE FROM post_tags WHERE post_id = ?').run(postId);
  if (!tags || !tags.length) return;
  for (const tagName of tags) {
    let tag = db.prepare('SELECT id FROM tags WHERE name = ?').get(tagName.trim().toLowerCase());
    if (!tag) {
      const res = db.prepare('INSERT INTO tags (name) VALUES (?)').run(tagName.trim().toLowerCase());
      tag = { id: res.lastInsertRowid };
    }
    db.prepare('INSERT OR IGNORE INTO post_tags (post_id, tag_id) VALUES (?, ?)').run(postId, tag.id);
  }
}

// Get all posts
router.get('/', optionalAuth, (req, res) => {
  const db = getDb();
  const { page = 1, limit = 10, tag, author, search } = req.query;
  const offset = (page - 1) * limit;

  let query = `SELECT p.*, u.username, u.avatar,
    (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id) as comment_count,
    (SELECT COUNT(*) FROM likes l WHERE l.post_id = p.id) as like_count
    FROM posts p JOIN users u ON p.author_id = u.id WHERE p.published = 1`;
  const params = [];

  if (tag) {
    query += ` AND p.id IN (SELECT pt.post_id FROM post_tags pt JOIN tags t ON pt.tag_id = t.id WHERE t.name = ?)`;
    params.push(tag);
  }
  if (author) {
    query += ` AND u.username = ?`;
    params.push(author);
  }
  if (search) {
    query += ` AND (p.title LIKE ? OR p.content LIKE ?)`;
    params.push(`%${search}%`, `%${search}%`);
  }

  const total = db.prepare(`SELECT COUNT(*) as count FROM (${query})`).get(...params).count;
  query += ` ORDER BY p.created_at DESC LIMIT ? OFFSET ?`;
  params.push(Number(limit), Number(offset));

  const posts = db.prepare(query).all(...params);
  const postsWithTags = posts.map(p => ({ ...p, tags: getPostTags(db, p.id) }));

  res.json({ posts: postsWithTags, total, page: Number(page), totalPages: Math.ceil(total / limit) });
});

// Get single post
router.get('/:slug', optionalAuth, (req, res) => {
  const db = getDb();
  const post = db.prepare(`SELECT p.*, u.username, u.avatar, u.bio as author_bio,
    (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id) as comment_count,
    (SELECT COUNT(*) FROM likes l WHERE l.post_id = p.id) as like_count
    FROM posts p JOIN users u ON p.author_id = u.id WHERE p.slug = ?`).get(req.params.slug);

  if (!post) return res.status(404).json({ message: 'Post not found' });

  db.prepare('UPDATE posts SET views = views + 1 WHERE id = ?').run(post.id);

  const liked = req.user ? !!db.prepare('SELECT id FROM likes WHERE post_id = ? AND user_id = ?').get(post.id, req.user.id) : false;
  res.json({ ...post, tags: getPostTags(db, post.id), liked });
});

// Create post
router.post('/', auth, (req, res) => {
  const { title, content, excerpt, cover_image, tags, published = true } = req.body;
  if (!title || !content) return res.status(400).json({ message: 'Title and content required' });

  const db = getDb();
  const slug = slugify(title);
  const result = db.prepare('INSERT INTO posts (title, slug, content, excerpt, cover_image, author_id, published) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(title, slug, content, excerpt || content.slice(0, 200), cover_image || null, req.user.id, published ? 1 : 0);

  setPostTags(db, result.lastInsertRowid, tags);
  const post = db.prepare('SELECT p.*, u.username FROM posts p JOIN users u ON p.author_id = u.id WHERE p.id = ?').get(result.lastInsertRowid);
  res.status(201).json({ ...post, tags: getPostTags(db, post.id) });
});

// Update post
router.put('/:id', auth, (req, res) => {
  const db = getDb();
  const post = db.prepare('SELECT * FROM posts WHERE id = ?').get(req.params.id);
  if (!post) return res.status(404).json({ message: 'Post not found' });
  if (post.author_id !== req.user.id) return res.status(403).json({ message: 'Forbidden' });

  const { title, content, excerpt, cover_image, tags, published } = req.body;
  db.prepare('UPDATE posts SET title = ?, content = ?, excerpt = ?, cover_image = ?, published = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
    .run(title || post.title, content || post.content, excerpt || post.excerpt, cover_image ?? post.cover_image, published !== undefined ? (published ? 1 : 0) : post.published, post.id);

  if (tags) setPostTags(db, post.id, tags);
  const updated = db.prepare('SELECT p.*, u.username FROM posts p JOIN users u ON p.author_id = u.id WHERE p.id = ?').get(post.id);
  res.json({ ...updated, tags: getPostTags(db, post.id) });
});

// Delete post
router.delete('/:id', auth, (req, res) => {
  const db = getDb();
  const post = db.prepare('SELECT * FROM posts WHERE id = ?').get(req.params.id);
  if (!post) return res.status(404).json({ message: 'Post not found' });
  if (post.author_id !== req.user.id) return res.status(403).json({ message: 'Forbidden' });
  db.prepare('DELETE FROM posts WHERE id = ?').run(post.id);
  res.json({ message: 'Post deleted' });
});

// Like/Unlike post
router.post('/:id/like', auth, (req, res) => {
  const db = getDb();
  const existing = db.prepare('SELECT id FROM likes WHERE post_id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (existing) {
    db.prepare('DELETE FROM likes WHERE post_id = ? AND user_id = ?').run(req.params.id, req.user.id);
    res.json({ liked: false });
  } else {
    db.prepare('INSERT INTO likes (post_id, user_id) VALUES (?, ?)').run(req.params.id, req.user.id);
    res.json({ liked: true });
  }
});

// Get tags list
router.get('/meta/tags', (req, res) => {
  const db = getDb();
  const tags = db.prepare('SELECT t.name, COUNT(pt.post_id) as count FROM tags t JOIN post_tags pt ON t.id = pt.tag_id GROUP BY t.id ORDER BY count DESC').all();
  res.json(tags);
});

module.exports = router;
