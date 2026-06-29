import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

const productsPath = path.join(__dirname, 'data', 'products.json');
const ordersPath = path.join(__dirname, 'data', 'orders.json');

const readJson = (filePath, fallback) => {
  if (!fs.existsSync(filePath)) {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, JSON.stringify(fallback, null, 2));
  }
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
};

const writeJson = (filePath, data) => {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
};

const products = readJson(productsPath, [
  { id: 1, name: 'Wireless Headphones', price: 99, category: 'Audio', description: 'Noise-cancelling over-ear headphones.' },
  { id: 2, name: 'Smart Watch', price: 149, category: 'Wearables', description: 'Fitness and notification tracking.' },
  { id: 3, name: 'Laptop Sleeve', price: 29, category: 'Accessories', description: 'Protective padded sleeve for laptops.' },
  { id: 4, name: 'Mechanical Keyboard', price: 89, category: 'Accessories', description: 'Tactile keyboard with RGB lighting.' }
]);

let orders = readJson(ordersPath, []);

const requireRole = (req, res, next) => {
  const role = req.headers['x-user-role'];
  if (role === 'admin') {
    return next();
  }
  return res.status(403).json({ message: 'Admin access required.' });
};

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password required' });
  }

  // Accept any email and password
  const isAdmin = email.includes('admin');
  return res.json({ 
    token: 'user-token', 
    user: { 
      name: email.split('@')[0], 
      email, 
      role: isAdmin ? 'admin' : 'user' 
    } 
  });
});

app.get('/api/products', (req, res) => {
  res.json(products);
});

app.post('/api/products', requireRole, (req, res) => {
  const newProduct = {
    id: Date.now(),
    name: req.body.name,
    price: Number(req.body.price),
    category: req.body.category,
    description: req.body.description
  };

  products.push(newProduct);
  writeJson(productsPath, products);
  res.status(201).json(newProduct);
});

app.get('/api/orders', (req, res) => {
  res.json(orders);
});

app.post('/api/orders', (req, res) => {
  const newOrder = {
    id: Date.now(),
    customer: req.body.customer,
    items: req.body.items,
    total: req.body.total,
    status: 'Placed',
    createdAt: new Date().toISOString()
  };

  orders.push(newOrder);
  writeJson(ordersPath, orders);
  res.status(201).json(newOrder);
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
