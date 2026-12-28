'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '../../lib/auth';
import { gql } from '../../lib/api';
import {
  MY_CART_QUERY,
  UPDATE_CART_ITEM_MUTATION,
  REMOVE_FROM_CART_MUTATION,
  CLEAR_CART_MUTATION,
  CHECKOUT_MUTATION,
} from '../../lib/queries';

interface CartItem {
  id: string;
  productId: string;
  productName: string;
  productImage?: string;
  price: number;
  currency: string;
  quantity: number;
  total: number;
  availableStock: number;
}

interface Cart {
  id: string;
  items: CartItem[];
  totalItems: number;
  totalAmount: number;
  currency: string;
}

export default function CartPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [cart, setCart] = useState<Cart | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [distanceKm, setDistanceKm] = useState('0');
  const [isPeak, setIsPeak] = useState(false);
  const [shippingAddress, setShippingAddress] = useState('');

  const fetchCart = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await gql<{ myCart: Cart }>(MY_CART_QUERY);
      setCart(data.myCart);
    } catch (err: any) {
      setError(err.message || 'Failed to load cart');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading && user) {
      fetchCart();
    } else if (!authLoading && !user) {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, user]);

  const updateQty = async (itemId: string, quantity: number) => {
    if (quantity < 1) return;
    setBusy(true);
    setError('');
    try {
      await gql(UPDATE_CART_ITEM_MUTATION, { itemId, quantity });
      await fetchCart();
    } catch (err: any) {
      setError(err.message || 'Update failed');
    } finally {
      setBusy(false);
    }
  };

  const removeItem = async (itemId: string) => {
    setBusy(true);
    setError('');
    try {
      await gql(REMOVE_FROM_CART_MUTATION, { itemId });
      await fetchCart();
    } catch (err: any) {
      setError(err.message || 'Remove failed');
    } finally {
      setBusy(false);
    }
  };

  const clearCart = async () => {
    setBusy(true);
    setError('');
    try {
      await gql(CLEAR_CART_MUTATION);
      await fetchCart();
    } catch (err: any) {
      setError(err.message || 'Clear failed');
    } finally {
      setBusy(false);
    }
  };

  const checkout = async () => {
    setBusy(true);
    setError('');
    try {
      const addr = shippingAddress ? JSON.stringify({ text: shippingAddress }) : null;
      const data = await gql<{ checkout: any }>(CHECKOUT_MUTATION, {
        shippingAddress: addr,
        notes: null,
        distanceKm: parseFloat(distanceKm) || 0,
        isPeak,
      });
      router.push('/orders');
    } catch (err: any) {
      setError(err.message || 'Checkout failed');
    } finally {
      setBusy(false);
    }
  };

  if (authLoading) return <p>Loading...</p>;
  if (!user) {
    return (
      <div style={{ textAlign: 'center', padding: '2rem' }}>
        <h2>Please log in</h2>
        <p style={{ marginTop: '1rem' }}>
          <Link href="/login" style={{ color: '#667eea' }}>
            Login
          </Link>{' '}
          or{' '}
          <Link href="/register" style={{ color: '#667eea' }}>
            register
          </Link>
        </p>
      </div>
    );
  }

  return (
    <div>
      <h1 style={{ marginBottom: '1.5rem' }}>My Cart</h1>

      {error && (
        <div
          style={{
            background: '#fed7d7',
            color: '#c53030',
            padding: '0.75rem',
            borderRadius: '0.25rem',
            marginBottom: '1rem',
          }}
        >
          {error}
        </div>
      )}

      {loading ? (
        <p>Loading cart...</p>
      ) : !cart || cart.items.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '2rem', color: '#718096' }}>
          <p>Your cart is empty.</p>
          <Link
            href="/shop"
            style={{
              display: 'inline-block',
              marginTop: '1rem',
              background: '#667eea',
              color: 'white',
              padding: '0.6rem 1.2rem',
              borderRadius: '0.25rem',
              textDecoration: 'none',
              fontWeight: 600,
            }}
          >
            Browse products
          </Link>
        </div>
      ) : (
        <>
          <div style={{ background: 'white', borderRadius: '0.5rem', border: '1px solid #e2e8f0', overflow: 'hidden', marginBottom: '1.5rem' }}>
            {cart.items.map((item) => (
              <div
                key={item.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '1rem',
                  padding: '1rem',
                  borderBottom: '1px solid #edf2f7',
                }}
              >
                <div
                  style={{
                    width: '60px',
                    height: '60px',
                    background: '#edf2f7',
                    borderRadius: '0.25rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '1.5rem',
                  }}
                >
                  🛍️
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600 }}>{item.productName}</div>
                  <div style={{ fontSize: '0.85rem', color: '#718096' }}>
                    {item.price.toFixed(2)} {item.currency} each · {item.availableStock} in stock
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <button
                    onClick={() => updateQty(item.id, item.quantity - 1)}
                    disabled={busy || item.quantity <= 1}
                    style={{ width: '30px', height: '30px', border: '1px solid #cbd5e0', background: 'white', borderRadius: '0.25rem', cursor: 'pointer' }}
                  >
                    −
                  </button>
                  <span style={{ minWidth: '30px', textAlign: 'center' }}>{item.quantity}</span>
                  <button
                    onClick={() => updateQty(item.id, item.quantity + 1)}
                    disabled={busy || item.quantity >= item.availableStock}
                    style={{ width: '30px', height: '30px', border: '1px solid #cbd5e0', background: 'white', borderRadius: '0.25rem', cursor: 'pointer' }}
                  >
                    +
                  </button>
                </div>
                <div style={{ fontWeight: 700, minWidth: '90px', textAlign: 'right' }}>
                  {item.total.toFixed(2)} {item.currency}
                </div>
                <button
                  onClick={() => removeItem(item.id)}
                  disabled={busy}
                  style={{ background: 'transparent', border: 'none', color: '#e53e3e', cursor: 'pointer', fontSize: '1.1rem' }}
                  title="Remove"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>

          <div style={{ background: 'white', borderRadius: '0.5rem', border: '1px solid #e2e8f0', padding: '1.5rem', marginBottom: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
              <span>Items ({cart.totalItems})</span>
              <span style={{ fontWeight: 700 }}>
                {cart.totalAmount.toFixed(2)} {cart.currency}
              </span>
            </div>
            <div style={{ fontSize: '0.85rem', color: '#718096', marginBottom: '1rem' }}>
              Delivery fee and platform fee are added at checkout based on distance and goods value.
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1rem' }}>
              <label>
                <span style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.25rem' }}>Distance (km)</span>
                <input
                  type="number"
                  min="0"
                  step="0.1"
                  value={distanceKm}
                  onChange={(e) => setDistanceKm(e.target.value)}
                  style={{ width: '100%', padding: '0.5rem', border: '1px solid #cbd5e0', borderRadius: '0.25rem' }}
                />
              </label>
              <label>
                <span style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.25rem' }}>Shipping address (optional)</span>
                <input
                  type="text"
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  placeholder="e.g. Ngong Rd, Nairobi"
                  style={{ width: '100%', padding: '0.5rem', border: '1px solid #cbd5e0', borderRadius: '0.25rem' }}
                />
              </label>
            </div>

            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
              <input type="checkbox" checked={isPeak} onChange={(e) => setIsPeak(e.target.checked)} />
              <span style={{ fontSize: '0.9rem' }}>Peak hour (×1.25 delivery)</span>
            </label>

            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button
                onClick={checkout}
                disabled={busy}
                style={{
                  flex: 1,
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
                {busy ? 'Processing...' : 'Proceed to checkout'}
              </button>
              <button
                onClick={clearCart}
                disabled={busy}
                style={{
                  background: 'white',
                  color: '#e53e3e',
                  border: '1px solid #e53e3e',
                  padding: '0.75rem 1rem',
                  borderRadius: '0.25rem',
                  cursor: 'pointer',
                }}
              >
                Clear
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}