import { useEffect, useMemo, useState } from 'react';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import CartPage from './pages/CartPage';
import LoginPage from './pages/LoginPage';

const API = '/api';

// Protected Route Component - redirects to login if not authenticated
const ProtectedRoute = ({ element, isAuthenticated }) => {
  return isAuthenticated ? element : <Navigate to="/login" replace />;
};

export default function App() {
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [user, setUser] = useState(null);
  const [adminMode, setAdminMode] = useState(false);
  const [productForm, setProductForm] = useState({ name: '', price: '', category: '', description: '' });

  useEffect(() => {
    fetch(`${API}/products`)
      .then((res) => res.json())
      .then((data) => setProducts(data));
  }, []);

  const addToCart = (product) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        return prev.map((item) => (item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item));
      }
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const login = async ({ email, password }) => {
    const res = await fetch(`${API}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });

    if (!res.ok) return false;
    const data = await res.json();
    setUser(data.user);
    setAdminMode(data.user.role === 'admin');
    return true;
  };

  const checkout = async () => {
    if (!cart.length) return;

    const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const res = await fetch(`${API}/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ customer: user?.name || 'Guest', items: cart, total })
    });

    if (res.ok) {
      setCart([]);
      alert('Order placed successfully!');
      navigate('/');
    }
  };

  const addProduct = async (e) => {
    e.preventDefault();
    const res = await fetch(`${API}/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-user-role': user?.role || 'user'
      },
      body: JSON.stringify(productForm)
    });

    if (res.ok) {
      const newProduct = await res.json();
      setProducts((prev) => [...prev, newProduct]);
      setProductForm({ name: '', price: '', category: '', description: '' });
    }
  };

  const updateProductForm = (key, value) => {
    setProductForm((prev) => ({ ...prev, [key]: value }));
  };

  const productsPage = (
    <div className="app-shell">
      <header className="hero">
        <div>
          <h1>NovaCart</h1>
          <p>Modern shopping made simple.</p>
        </div>

        <div className="auth-card">
          {user ? (
            <p className="welcome" style={{ margin: 0 }}>
              Welcome, {user.name} ({user.role})
            </p>
          ) : (
            <p className="welcome" style={{ margin: 0 }}>
              You are browsing as Guest
            </p>
          )}

          <button onClick={() => navigate('/login')} style={{ marginTop: 8 }}>
            {user ? 'Switch Account' : 'Login'}
          </button>
          <button onClick={() => navigate('/cart')} style={{ marginTop: 8 }}>
            Go to Cart ({cart.reduce((s, i) => s + i.quantity, 0)})
          </button>
        </div>
      </header>

      <main className="content-grid">
        <section>
          <h2>Products</h2>
          <div className="products-grid">
            {products.map((product) => (
              <div key={product.id} className="card">
                <h3>{product.name}</h3>
                <p>{product.description}</p>
                <span>${product.price}</span>
                <button onClick={() => addToCart(product)}>Add to Cart</button>
              </div>
            ))}
          </div>
        </section>

        <aside className="sidebar">
          <h2>Cart</h2>
          {cart.length === 0 ? (
            <p>No items yet.</p>
          ) : (
            cart.map((item) => (
              <div key={item.id} className="cart-item">
                <strong>{item.name}</strong>
                <span>x{item.quantity}</span>
              </div>
            ))
          )}
          <button className="checkout" onClick={() => navigate('/cart')} disabled={cart.length === 0}>
            View / Checkout
          </button>

          {adminMode && (
            <form onSubmit={addProduct} className="admin-form">
              <h3>Add Product</h3>
              <input value={productForm.name} onChange={(e) => updateProductForm('name', e.target.value)} placeholder="Name" />
              <input value={productForm.price} onChange={(e) => updateProductForm('price', e.target.value)} placeholder="Price" />
              <input value={productForm.category} onChange={(e) => updateProductForm('category', e.target.value)} placeholder="Category" />
              <input value={productForm.description} onChange={(e) => updateProductForm('description', e.target.value)} placeholder="Description" />
              <button type="submit">Save Product</button>
            </form>
          )}
        </aside>
      </main>
    </div>
  );

  return (
    <Routes>
      {/* Login route - accessible to everyone */}
      <Route path="/login" element={<LoginPage onLogin={login} />} />

      {/* Protected routes - only accessible after login */}
      <Route
        path="/cart"
        element={
          <ProtectedRoute
            isAuthenticated={!!user}
            element={
              <CartPage
                cart={cart}
                user={user}
                adminMode={adminMode}
                onCheckout={checkout}
                onAddProduct={addProduct}
                productForm={productForm}
                onChangeProductForm={updateProductForm}
                onGoProducts={() => navigate('/')}
              />
            }
          />
        }
      />
      <Route
        path="/"
        element={<ProtectedRoute isAuthenticated={!!user} element={productsPage} />}
      />

      {/* Default route - redirect to login if not authenticated, else products */}
      <Route path="*" element={<Navigate to={user ? '/' : '/login'} replace />} />
    </Routes>
  );
}

