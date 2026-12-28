'use client';

import Link from 'next/link';
import { useAuth } from '../../lib/auth';
import { useRouter } from 'next/navigation';

export default function Nav() {
  const { user, logout } = useAuth();
  const router = useRouter();

  const handleLogout = () => {
    logout();
    router.push('/');
  };

  return (
    <nav
      style={{
        background: '#667eea',
        color: 'white',
        padding: '0.75rem 2rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '1rem',
      }}
    >
      <Link href="/" style={{ color: 'white', textDecoration: 'none', fontWeight: 700, fontSize: '1.2rem' }}>
        🛒 FINJE
      </Link>

      <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
        <Link href="/shop" style={{ color: 'white', textDecoration: 'none' }}>Shop</Link>
        {user && (
          <>
            <Link href="/cart" style={{ color: 'white', textDecoration: 'none' }}>Cart</Link>
            <Link href="/orders" style={{ color: 'white', textDecoration: 'none' }}>Orders</Link>
            <Link href="/errands" style={{ color: 'white', textDecoration: 'none' }}>Errands</Link>
            <Link href="/wallet" style={{ color: 'white', textDecoration: 'none' }}>Wallet</Link>
            {user.role === 'DELIVERY_PARTNER' && (
              <Link href="/rider" style={{ color: 'white', textDecoration: 'none' }}>Rider</Link>
            )}
            {user.role === 'SELLER' && (
              <Link href="/seller" style={{ color: 'white', textDecoration: 'none' }}>Seller</Link>
            )}
            {user.role === 'ADMIN' && (
              <Link href="/admin" style={{ color: 'white', textDecoration: 'none' }}>Admin</Link>
            )}
          </>
        )}
      </div>

      <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
        {user ? (
          <>
            <span style={{ fontSize: '0.9rem', opacity: 0.85 }}>
              {user.username} ({user.role})
            </span>
            <button
              onClick={handleLogout}
              style={{
                background: 'white',
                color: '#667eea',
                border: 'none',
                padding: '0.4rem 0.9rem',
                borderRadius: '0.25rem',
                cursor: 'pointer',
                fontWeight: 600,
              }}
            >
              Logout
            </button>
          </>
        ) : (
          <>
            <Link
              href="/login"
              style={{
                color: 'white',
                textDecoration: 'none',
                padding: '0.4rem 0.9rem',
                border: '1px solid white',
                borderRadius: '0.25rem',
              }}
            >
              Login
            </Link>
            <Link
              href="/register"
              style={{
                background: 'white',
                color: '#667eea',
                textDecoration: 'none',
                padding: '0.4rem 0.9rem',
                borderRadius: '0.25rem',
                fontWeight: 600,
              }}
            >
              Register
            </Link>
          </>
        )}
      </div>
    </nav>
  );
}