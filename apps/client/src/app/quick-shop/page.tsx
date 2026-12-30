'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '../../lib/auth';

export default function QuickShopPage() {
  const router = useRouter();
  const { register, user } = useAuth();
  const [businessName, setBusinessName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const username = businessName.toLowerCase().replace(/[^a-z0-9]/g, '_').slice(0, 20) || `shop${Date.now()}`;
      await register(email, username, password, 'SELLER');
      router.push('/seller');
    } catch (err: any) {
      setError(err.message || 'Registration failed');
    } finally {
      setBusy(false);
    }
  };

  if (user) {
    return (
      <div style={{ maxWidth: '460px', margin: '2rem auto', textAlign: 'center' }}>
        <h2>You are already signed in</h2>
        <p style={{ marginTop: '1rem' }}>Go to your seller dashboard to add products.</p>
        <Link href="/seller" style={{ display: 'inline-block', marginTop: '1rem', background: '#667eea', color: 'white', padding: '0.6rem 1.2rem', borderRadius: '0.25rem', textDecoration: 'none', fontWeight: 600 }}>
          Seller dashboard
        </Link>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '460px', margin: '2rem auto', background: 'white', padding: '2rem', borderRadius: '0.5rem', border: '1px solid #e2e8f0' }}>
      <h1 style={{ marginBottom: '0.5rem' }}>Start selling on FINJE</h1>
      <p style={{ fontSize: '0.85rem', color: '#718096', marginBottom: '1.5rem' }}>
        Create a seller account in seconds. After sign-up you'll be able to add your products right away.
      </p>
      <form onSubmit={onSubmit}>
        <label style={{ display: 'block', marginBottom: '0.75rem' }}>
          <span style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.25rem' }}>Business name</span>
          <input type="text" required value={businessName} onChange={(e) => setBusinessName(e.target.value)} placeholder="e.g. Mama Njeri's Duka" style={{ width: '100%', padding: '0.6rem', border: '1px solid #cbd5e0', borderRadius: '0.25rem' }} />
        </label>
        <label style={{ display: 'block', marginBottom: '0.75rem' }}>
          <span style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.25rem' }}>Email</span>
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} style={{ width: '100%', padding: '0.6rem', border: '1px solid #cbd5e0', borderRadius: '0.25rem' }} />
        </label>
        <label style={{ display: 'block', marginBottom: '0.75rem' }}>
          <span style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.25rem' }}>Phone (optional)</span>
          <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} style={{ width: '100%', padding: '0.6rem', border: '1px solid #cbd5e0', borderRadius: '0.25rem' }} />
        </label>
        <label style={{ display: 'block', marginBottom: '1rem' }}>
          <span style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.25rem' }}>Password (min 6)</span>
          <input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} style={{ width: '100%', padding: '0.6rem', border: '1px solid #cbd5e0', borderRadius: '0.25rem' }} />
        </label>
        {error && (
          <div style={{ background: '#fed7d7', color: '#c53030', padding: '0.6rem', borderRadius: '0.25rem', marginBottom: '1rem', fontSize: '0.9rem' }}>
            {error}
          </div>
        )}
        <button type="submit" disabled={busy} style={{ width: '100%', background: '#667cff', color: 'white', border: 'none', padding: '0.75rem', borderRadius: '0.25rem', fontWeight: 700, cursor: 'pointer', opacity: busy ? 0.6 : 1 }}>
          {busy ? 'Creating account...' : 'Create seller account'}
        </button>
      </form>
      <p style={{ marginTop: '1rem', fontSize: '0.9rem', textAlign: 'center' }}>
        Already selling? <Link href="/login" style={{ color: '#667eea' }}>Login</Link>
      </p>
    </div>
  );
}