'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '../../lib/auth';

export default function RegisterPage() {
  const router = useRouter();
  const { register } = useAuth();
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('USER');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await register(email, username, password, role);
      router.push('/wallet');
    } catch (err: any) {
      setError(err.message || 'Registration failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      style={{
        maxWidth: '460px',
        margin: '2rem auto',
        background: 'white',
        padding: '2rem',
        borderRadius: '0.5rem',
        border: '1px solid #e2e8f0',
      }}
    >
      <h1 style={{ marginBottom: '1.5rem' }}>Create your FINJE account</h1>
      <form onSubmit={onSubmit}>
        <label style={{ display: 'block', marginBottom: '0.75rem' }}>
          <span style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.9rem' }}>Email</span>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            style={{ width: '100%', padding: '0.6rem', border: '1px solid #cbd5e0', borderRadius: '0.25rem' }}
          />
        </label>
        <label style={{ display: 'block', marginBottom: '0.75rem' }}>
          <span style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.9rem' }}>Username</span>
          <input
            type="text"
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            style={{ width: '100%', padding: '0.6rem', border: '1px solid #cbd5e0', borderRadius: '0.25rem' }}
          />
        </label>
        <label style={{ display: 'block', marginBottom: '0.75rem' }}>
          <span style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.9rem' }}>Password</span>
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={{ width: '100%', padding: '0.6rem', border: '1px solid #cbd5e0', borderRadius: '0.25rem' }}
          />
        </label>
        <label style={{ display: 'block', marginBottom: '1rem' }}>
          <span style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.9rem' }}>I want to...</span>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            style={{ width: '100%', padding: '0.6rem', border: '1px solid #cbd5e0', borderRadius: '0.25rem' }}
          >
            <option value="USER">Shop (customer)</option>
            <option value="SELLER">Sell products (seller)</option>
            <option value="DELIVERY_PARTNER">Deliver (rider)</option>
          </select>
        </label>
        {error && (
          <div
            style={{
              background: '#fed7d7',
              color: '#c53030',
              padding: '0.6rem',
              borderRadius: '0.25rem',
              marginBottom: '1rem',
              fontSize: '0.9rem',
            }}
          >
            {error}
          </div>
        )}
        <button
          type="submit"
          disabled={busy}
          style={{
            width: '100%',
            background: '#667eea',
            color: 'white',
            border: 'none',
            padding: '0.75rem',
            borderRadius: '0.25rem',
            fontWeight: 700,
            cursor: 'pointer',
            opacity: busy ? 0.6 : 1,
          }}
        >
          {busy ? 'Creating account...' : 'Create account'}
        </button>
      </form>
      <p style={{ marginTop: '1rem', fontSize: '0.9rem', textAlign: 'center' }}>
        Already have an account? <Link href="/login" style={{ color: '#667eea' }}>Login</Link>
      </p>
    </div>
  );
}