import { useMemo } from 'react';

export default function CartPage({ cart, user, adminMode, onCheckout, onAddProduct, productForm, onChangeProductForm, onGoProducts }) {
  const total = useMemo(() => {
    return cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  }, [cart]);

  return (
    <div className="app-shell">
      <header className="hero">
        <div>
          <h1>NovaCart</h1>
          <p>Modern shopping made simple.</p>
        </div>

        <div className="auth-card" style={{ minWidth: 260 }}>
          {user ? (
            <p className="welcome" style={{ margin: 0 }}>
              Welcome, {user.name} ({user.role})
            </p>
          ) : (
            <p className="welcome" style={{ margin: 0 }}>
              You are browsing as Guest
            </p>
          )}

          <button onClick={onGoProducts} style={{ marginTop: 8, width: '100%' }}>
            Back to Products
          </button>
        </div>
      </header>

      <main className="content-grid">
        <section>
          <h2>Cart</h2>
          {cart.length === 0 ? (
            <p>No items yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {cart.map((item) => (
                <div key={item.id} className="cart-item">
                  <strong>{item.name}</strong>
                  <span>
                    x{item.quantity} • ${item.price * item.quantity}
                  </span>
                </div>
              ))}

              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, marginTop: 8 }}>
                <span>Total</span>
                <span>${total}</span>
              </div>
            </div>
          )}

          <button className="checkout" onClick={onCheckout} disabled={cart.length === 0} style={{ marginTop: 16, width: '100%' }}>
            Checkout
          </button>
        </section>

        <aside className="sidebar">
          <h2>Admin</h2>
          {!adminMode ? (
            <p>Login as admin to add products.</p>
          ) : (
            <form onSubmit={onAddProduct} className="admin-form">
              <h3>Add Product</h3>
              <input
                value={productForm.name}
                onChange={(e) => onChangeProductForm('name', e.target.value)}
                placeholder="Name"
              />
              <input
                value={productForm.price}
                onChange={(e) => onChangeProductForm('price', e.target.value)}
                placeholder="Price"
              />
              <input
                value={productForm.category}
                onChange={(e) => onChangeProductForm('category', e.target.value)}
                placeholder="Category"
              />
              <input
                value={productForm.description}
                onChange={(e) => onChangeProductForm('description', e.target.value)}
                placeholder="Description"
              />
              <button type="submit">Save Product</button>
            </form>
          )}
        </aside>
      </main>
    </div>
  );
}

