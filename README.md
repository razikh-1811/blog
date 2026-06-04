# ✦ Inkwell — Blog Platform

A full-stack blogging platform built with React, Node.js/Express, and SQLite.

## Features

- **Auth**: Register, login, JWT-based authentication, profile management
- **Posts**: Create, edit, delete, publish/draft, cover images, tags, search, pagination
- **Comments**: Nested replies, edit & delete your own comments
- **Likes**: Like/unlike posts
- **Tags**: Tag filtering, tag cloud sidebar
- **Views**: Post view tracking

## Tech Stack

| Layer | Tech |
|-------|------|
| Frontend | React 18, React Router 6, Axios, react-hot-toast |
| Backend | Node.js, Express 4 |
| Database | SQLite (via better-sqlite3) |
| Auth | JWT + bcryptjs |
| Fonts | Playfair Display, Source Serif 4 |

## Project Structure

```
blog-platform/
├── backend/
│   ├── models/db.js          # SQLite schema & connection
│   ├── middleware/auth.js    # JWT middleware
│   ├── routes/
│   │   ├── auth.js           # /api/auth/*
│   │   ├── posts.js          # /api/posts/*
│   │   └── comments.js       # /api/posts/:slug/comments/*
│   ├── server.js             # Express app entry
│   └── .env.example
└── frontend/
    └── src/
        ├── components/       # Navbar, PostCard, Comment
        ├── pages/            # Home, Login, Register, PostDetail, CreatePost, EditPost, Profile
        ├── context/          # AuthContext
        └── services/api.js   # Axios API client
```

## Setup & Running

### 1. Install dependencies

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### 2. Configure backend

```bash
cd backend
cp .env.example .env
# Edit .env — change JWT_SECRET to something secure!
```

### 3. Start the backend

```bash
cd backend
npm run dev    # development (with nodemon)
# or
npm start      # production
```

Backend runs on: http://localhost:5000

### 4. Start the frontend (new terminal)

```bash
cd frontend
npm start
```

Frontend runs on: http://localhost:3000

The frontend proxies API calls to `localhost:5000` automatically.

## API Reference

### Auth
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | /api/auth/register | — | Register new user |
| POST | /api/auth/login | — | Login, get JWT |
| GET | /api/auth/me | ✓ | Get current user |
| PUT | /api/auth/me | ✓ | Update profile |
| PUT | /api/auth/me/password | ✓ | Change password |

### Posts
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /api/posts | — | List posts (pagination, search, tag filter) |
| GET | /api/posts/:slug | — | Get single post |
| POST | /api/posts | ✓ | Create post |
| PUT | /api/posts/:id | ✓ | Update post (owner only) |
| DELETE | /api/posts/:id | ✓ | Delete post (owner only) |
| POST | /api/posts/:id/like | ✓ | Toggle like |
| GET | /api/posts/meta/tags | — | Get all tags with counts |

### Comments
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | /api/posts/:slug/comments | — | Get nested comments |
| POST | /api/posts/:slug/comments | ✓ | Add comment or reply |
| PUT | /api/posts/:slug/comments/:id | ✓ | Edit comment (owner only) |
| DELETE | /api/posts/:slug/comments/:id | ✓ | Delete comment (owner only) |

## Production Build

```bash
# Build frontend
cd frontend && npm run build

# Set NODE_ENV=production in backend/.env
# Backend will serve the built frontend

cd backend && npm start
```

## Notes

- Database (`blog.db`) is auto-created in the `backend/` directory on first run
- No external database setup needed — SQLite is file-based
- JWT tokens expire after 7 days
- Cover images are URL-based (link to any image online)
