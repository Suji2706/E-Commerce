import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function LoginPage({ onLogin }) {
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    try {
      const ok = await onLogin({ email, password });
      if (ok) navigate('/');
      else setError('Invalid credentials');
    } catch {
      setError('Login failed');
    }
  };

  return (
    <div className="app-shell">
      <header className="hero">
        <div>
          <h1>NovaCart</h1>
          <p>Modern shopping made simple.</p>
        </div>
      </header>

      <main style={{ maxWidth: 420 }}>
        <div className="auth-card">
          <h2>Login</h2>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email"
            />
            <input
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              type="password"
            />

            <button type="submit">Login</button>
          </form>

          {error ? <p style={{ color: '#ef4444', margin: '8px 0 0' }}>{error}</p> : null}
        </div>
      </main>
    </div>
  );
}

