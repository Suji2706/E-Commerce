import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

const dataDir = path.join(__dirname, 'data');

const usersPath = path.join(dataDir, 'users.json');
const postsPath = path.join(dataDir, 'posts.json');
const commentsPath = path.join(dataDir, 'comments.json');

const readJson = (filePath, fallback) => {
  if (!fs.existsSync(filePath)) {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, JSON.stringify(fallback, null, 2));
  }
  const raw = fs.readFileSync(filePath, 'utf8');
  if (!raw.trim()) return fallback;
  return JSON.parse(raw);
};

const writeJson = (filePath, data) => {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
};

const users = readJson(usersPath, []);
const posts = readJson(postsPath, []);
const comments = readJson(commentsPath, []);

const JWT_SECRET = process.env.JWT_SECRET || 'blog-secret-change-me';

const base64url = (input) =>
  Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');

const signToken = (payload) => {
  const header = { alg: 'HS256', typ: 'JWT' };
  const headerPart = base64url(JSON.stringify(header));
  const payloadPart = base64url(JSON.stringify(payload));
  const data = `${headerPart}.${payloadPart}`;

  const signature = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(data)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');

  return `${data}.${signature}`;
};

const verifyToken = (token) => {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [headerPart, payloadPart, signature] = parts;

  const data = `${headerPart}.${payloadPart}`;
  const expected = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(data)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');

  if (expected !== signature) return null;

  try {
    return JSON.parse(Buffer.from(payloadPart.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
  } catch {
    return null;
  }
};

const authRequired = (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice('Bearer '.length) : null;
  const payload = verifyToken(token);
  if (!payload) return res.status(401).json({ message: 'Unauthorized' });

  req.auth = payload;
  next();
};

const canEditPost = (post, auth) => {
  if (!post) return false;
  if (auth.role === 'admin') return true;
  return post.authorId === auth.userId;
};

const canDeleteComment = (comment, auth) => {
  if (!comment) return false;
  if (auth.role === 'admin') return true;
  return comment.authorId === auth.userId;
};

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

// Auth
app.post('/api/auth/register', (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ message: 'name, email, password required' });
  }
  if (users.some((u) => u.email.toLowerCase() === String(email).toLowerCase())) {
    return res.status(409).json({ message: 'Email already registered' });
  }

  const passwordHash = crypto.createHash('sha256').update(String(password)).digest('hex');
  const role = String(email).toLowerCase().includes('admin') ? 'admin' : 'user';

  const user = {
    id: Date.now(),
    name,
    email,
    passwordHash,
    role,
    createdAt: new Date().toISOString()
  };

  users.push(user);
  writeJson(usersPath, users);

  const token = signToken({ userId: user.id, role: user.role });
  res.status(201).json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password required' });
  }

  const user = users.find((u) => u.email.toLowerCase() === String(email).toLowerCase());
  if (!user) return res.status(401).json({ message: 'Invalid credentials' });

  const passwordHash = crypto.createHash('sha256').update(String(password)).digest('hex');
  if (user.passwordHash !== passwordHash) return res.status(401).json({ message: 'Invalid credentials' });

  const token = signToken({ userId: user.id, role: user.role });
  res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
});

// Posts
app.get('/api/posts', (req, res) => {
  const sorted = [...posts].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json(sorted);
});

app.get('/api/posts/:id', (req, res) => {
  const id = Number(req.params.id);
  const post = posts.find((p) => p.id === id);
  if (!post) return res.status(404).json({ message: 'Post not found' });

  const author = users.find((u) => u.id === post.authorId);
  const response = { ...post, author: author ? { id: author.id, name: author.name, email: author.email, role: author.role } : null };
  res.json(response);
});

app.post('/api/posts', authRequired, (req, res) => {
  const { title, content } = req.body;
  if (!title || !content) return res.status(400).json({ message: 'title and content required' });

  const post = {
    id: Date.now(),
    title: String(title),
    content: String(content),
    authorId: req.auth.userId,
    createdAt: new Date().toISOString(),
    updatedAt: null
  };

  posts.push(post);
  writeJson(postsPath, posts);
  res.status(201).json(post);
});

app.put('/api/posts/:id', authRequired, (req, res) => {
  const id = Number(req.params.id);
  const post = posts.find((p) => p.id === id);
  if (!post) return res.status(404).json({ message: 'Post not found' });
  if (!canEditPost(post, req.auth)) return res.status(403).json({ message: 'Forbidden' });

  const { title, content } = req.body;
  if (!title || !content) return res.status(400).json({ message: 'title and content required' });

  post.title = String(title);
  post.content = String(content);
  post.updatedAt = new Date().toISOString();

  writeJson(postsPath, posts);
  res.json(post);
});

app.delete('/api/posts/:id', authRequired, (req, res) => {
  const id = Number(req.params.id);
  const postIndex = posts.findIndex((p) => p.id === id);
  if (postIndex === -1) return res.status(404).json({ message: 'Post not found' });

  const post = posts[postIndex];
  if (!canEditPost(post, req.auth)) return res.status(403).json({ message: 'Forbidden' });

  posts.splice(postIndex, 1);
  // Also remove related comments
  for (let i = comments.length - 1; i >= 0; i--) {
    if (comments[i].postId === id) comments.splice(i, 1);
  }

  writeJson(postsPath, posts);
  writeJson(commentsPath, comments);

  res.json({ message: 'Post deleted' });
});

// Comments
app.get('/api/posts/:id/comments', (req, res) => {
  const postId = Number(req.params.id);
  const post = posts.find((p) => p.id === postId);
  if (!post) return res.status(404).json({ message: 'Post not found' });

  const list = comments
    .filter((c) => c.postId === postId)
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
    .map((c) => {
      const author = users.find((u) => u.id === c.authorId);
      return {
        ...c,
        author: author ? { id: author.id, name: author.name, email: author.email, role: author.role } : null
      };
    });

  res.json(list);
});

app.post('/api/posts/:id/comments', authRequired, (req, res) => {
  const postId = Number(req.params.id);
  const post = posts.find((p) => p.id === postId);
  if (!post) return res.status(404).json({ message: 'Post not found' });

  const { content } = req.body;
  if (!content) return res.status(400).json({ message: 'content required' });

  const comment = {
    id: Date.now(),
    postId,
    content: String(content),
    authorId: req.auth.userId,
    createdAt: new Date().toISOString()
  };

  comments.push(comment);
  writeJson(commentsPath, comments);

  res.status(201).json(comment);
});

app.delete('/api/comments/:id', authRequired, (req, res) => {
  const commentId = Number(req.params.id);
  const commentIndex = comments.findIndex((c) => c.id === commentId);
  if (commentIndex === -1) return res.status(404).json({ message: 'Comment not found' });

  const comment = comments[commentIndex];
  if (!canDeleteComment(comment, req.auth)) return res.status(403).json({ message: 'Forbidden' });

  comments.splice(commentIndex, 1);
  writeJson(commentsPath, comments);

  res.json({ message: 'Comment deleted' });
});

app.listen(PORT, () => {
  console.log(`Blog API running on http://localhost:${PORT}`);
});

