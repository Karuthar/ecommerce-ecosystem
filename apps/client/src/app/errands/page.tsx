'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '../../lib/auth';
import { gql } from '../../lib/api';
import {
  CREATE_ERRAND_ORDER_MUTATION,
  CREATE_ERRAND_ESCROW_MUTATION,
  MY_ORDERS_QUERY,
  QUOTE_ERRAND_QUERY,
} from '../../lib/queries';

interface Order {
  id: string;
  orderNumber: string;
  orderCategory: string;
  orderType: string;
  status: string;
  totalAmount: number;
  goodsAmount: number;
  deliveryFee: number;
  platformFee: number;
  isPaid: boolean;
  isDelivered: boolean;
  createdAt: string;
  items: { id: string; productName: string; quantity: number; price: number; total: number }[];
  escrow?: { id: string; status: string; totalAmount: number };
  delivery?: { id: string; status: string; riderId?: string };
}

interface Quote {
  orderCategory: string;
  goodsAmount: number;
  deliveryFee: number;
  platformFee: number;
  totalAmount: number;
  distanceKm: number;
  isPeak: boolean;
  buyerLoyalty: number;
  riderPayout: number;
  riderStake: number;
  estimatedDeliveryMinutes: number;
}

export default function ErrandsPage() {
  const { user, loading: authLoading } = useAuth();

  const [description, setDescription] = useState('');
  const [estimatedGoods, setEstimatedGoods] = useState('');
  const [distanceKm, setDistanceKm] = useState('0');
  const [isPeak, setIsPeak] = useState(false);
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');

  const [quote, setQuote] = useState<Quote | null>(null);
  const [quoteError, setQuoteError] = useState('');

  const [errands, setErrands] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const fetchErrands = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await gql<{ myOrders: Order[] }>(MY_ORDERS_QUERY);
      setErrands(data.myOrders.filter((o) => o.orderType === 'ERRAND'));
    } catch (err: any) {
      setError(err.message || 'Failed to load errands');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading && user) fetchErrands();
    else if (!authLoading && !user) setLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, user]);

  // Debounced quote preview — re-run when goods/distance/peak change
  useEffect(() => {
    const est = parseFloat(estimatedGoods);
    if (!est || est <= 0) {
      setQuote(null);
      setQuoteError('');
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const data = await gql<{ quoteErrand: Quote }>(QUOTE_ERRAND_QUERY, {
          goodsAmount: est,
          distanceKm: parseFloat(distanceKm) || 0,
          isPeak,
        });
        setQuote(data.quoteErrand);
        setQuoteError('');
      } catch (err: any) {
        setQuote(null);
        setQuoteError(err.message || 'Quote failed');
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [estimatedGoods, distanceKm, isPeak]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const est = parseFloat(estimatedGoods);
      if (!est || est <= 0) throw new Error('Enter a valid goods estimate');
      const addr = address ? JSON.stringify({ text: address }) : null;
      await gql(CREATE_ERRAND_ORDER_MUTATION, {
        errandDescription: description,
        estimatedGoodsAmount: est,
        distanceKm: parseFloat(distanceKm) || 0,
        isPeak,
        shippingAddress: addr,
        notes: notes || null,
      });
      setDescription('');
      setEstimatedGoods('');
      setDistanceKm('0');
      setIsPeak(false);
      setAddress('');
      setNotes('');
      setQuote(null);
      await fetchErrands();
    } catch (err: any) {
      setError(err.message || 'Failed to create errand');
    } finally {
      setBusy(false);
    }
  };

  const fundEscrow = async (order: Order) => {
    setBusy(true);
    setError('');
    try {
      await gql(CREATE_ERRAND_ESCROW_MUTATION, { orderId: order.id });
      await fetchErrands();
    } catch (err: any) {
      setError(err.message || 'Escrow creation failed');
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
          <Link href="/login" style={{ color: '#667eea' }}>Login</Link>
        </p>
      </div>
    );
  }

  return (
    <div>
      <h1 style={{ marginBottom: '1.5rem' }}>Errands (offline shopping)</h1>

      {error && (
        <div style={{ background: '#fed7d7', color: '#c53030', padding: '0.75rem', borderRadius: '0.25rem', marginBottom: '1rem' }}>
          {error}
        </div>
      )}

      <div style={{ background: 'white', borderRadius: '0.5rem', border: '1px solid #e2e8f0', padding: '1.5rem', marginBottom: '2rem' }}>
        <h2 style={{ marginBottom: '1rem', fontSize: '1.2rem' }}>Create an errand</h2>
        <p style={{ fontSize: '0.85rem', color: '#718096', marginBottom: '1rem' }}>
          Goods ≤ 900 AND distance ≤ 1 km → FAST_ERRAND pricing (KSh 100 flat). Otherwise SHOPPING (KSh 100 + 35/km).
        </p>
        <form onSubmit={submit}>
          <label style={{ display: 'block', marginBottom: '0.75rem' }}>
            <span style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.25rem' }}>What to buy?</span>
            <input
              type="text"
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Buy 1 loaf of bread and 500ml milk from Naivas"
              style={{ width: '100%', padding: '0.6rem', border: '1px solid #cbd5e0', borderRadius: '0.25rem' }}
            />
          </label>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem', marginBottom: '0.75rem' }}>
            <label>
              <span style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.25rem' }}>Estimated goods (KSh)</span>
              <input
                type="number"
                min="1"
                step="0.01"
                required
                value={estimatedGoods}
                onChange={(e) => setEstimatedGoods(e.target.value)}
                style={{ width: '100%', padding: '0.6rem', border: '1px solid #cbd5e0', borderRadius: '0.25rem' }}
              />
            </label>
            <label>
              <span style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.25rem' }}>Distance (km)</span>
              <input
                type="number"
                min="0"
                step="0.1"
                value={distanceKm}
                onChange={(e) => setDistanceKm(e.target.value)}
                style={{ width: '100%', padding: '0.6rem', border: '1px solid #cbd5e0', borderRadius: '0.25rem' }}
              />
            </label>
            <label>
              <span style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.25rem' }}>Delivery address (optional)</span>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="e.g. Ngong Rd, Nairobi"
                style={{ width: '100%', padding: '0.6rem', border: '1px solid #cbd5e0', borderRadius: '0.25rem' }}
              />
            </label>
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
            <input type="checkbox" checked={isPeak} onChange={(e) => setIsPeak(e.target.checked)} />
            <span style={{ fontSize: '0.9rem' }}>Peak hour (×1.25 delivery — SHOPPING only)</span>
          </label>

          {quote && (
            <div style={{ background: '#f7fafc', borderRadius: '0.5rem', border: '1px solid #e2e8f0', padding: '1rem', marginBottom: '1rem', fontSize: '0.9rem' }}>
              <div style={{ fontWeight: 700, marginBottom: '0.5rem' }}>
                Quote — {quote.orderCategory}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                <div>Goods: <strong>{quote.goodsAmount.toFixed(2)}</strong></div>
                <div>Delivery: <strong>{quote.deliveryFee.toFixed(2)}</strong></div>
                <div>Platform fee: <strong>{quote.platformFee.toFixed(2)}</strong></div>
                <div>Total: <strong>{quote.totalAmount.toFixed(2)} DEBIT</strong></div>
              </div>
              <div style={{ fontSize: '0.8rem', color: '#718096', marginTop: '0.5rem' }}>
                You will earn {quote.buyerLoyalty.toFixed(2)} loyalty · Rider gets {quote.riderPayout.toFixed(2)} + {quote.riderStake.toFixed(2)} stake · ETA ≈ {quote.estimatedDeliveryMinutes} min
              </div>
            </div>
          )}
          {quoteError && (
            <div style={{ background: '#fed7d7', color: '#c53030', padding: '0.5rem', borderRadius: '0.25rem', marginBottom: '0.75rem', fontSize: '0.85rem' }}>
              {quoteError}
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            style={{
              background: '#667eea',
              color: 'white',
              border: 'none',
              padding: '0.75rem 1.5rem',
              borderRadius: '0.25rem',
              fontWeight: 700,
              cursor: 'pointer',
              opacity: busy ? 0.6 : 1,
            }}
          >
            {busy ? 'Creating...' : 'Create errand'}
          </button>
        </form>
      </div>

      <h2 style={{ marginBottom: '1rem', fontSize: '1.2rem' }}>My errands</h2>

      {loading ? (
        <p>Loading...</p>
      ) : errands.length === 0 ? (
        <p style={{ color: '#718096' }}>No errands yet. Create one above.</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {errands.map((o) => (
            <div key={o.id} style={{ background: 'white', borderRadius: '0.5rem', border: '1px solid #e2e8f0', padding: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem' }}>
                <div>
                  <div style={{ fontWeight: 600 }}>{o.orderNumber}</div>
                  <div style={{ fontSize: '0.8rem', color: '#718096' }}>
                    {o.orderCategory} · {new Date(o.createdAt).toLocaleString()}
                  </div>
                  <div style={{ fontSize: '0.85rem', marginTop: '0.25rem' }}>
                    {o.items[0]?.productName}
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontWeight: 700 }}>{o.totalAmount.toFixed(2)} DEBIT</div>
                  <div style={{ fontSize: '0.8rem', color: '#718096' }}>{o.status}</div>
                  {o.escrow && (
                    <div style={{ fontSize: '0.75rem', color: '#38a169' }}>
                      Escrow: {o.escrow.status}
                    </div>
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.75rem', flexWrap: 'wrap' }}>
                {!o.escrow && o.status === 'PENDING' && (
                  <button
                    onClick={() => fundEscrow(o)}
                    disabled={busy}
                    style={{
                      background: '#667eea',
                      color: 'white',
                      border: 'none',
                      padding: '0.45rem 0.9rem',
                      borderRadius: '0.25rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Fund escrow
                  </button>
                )}
                <Link
                  href="/orders"
                  style={{
                    background: 'white',
                    color: '#667eea',
                    border: '1px solid #667eea',
                    padding: '0.45rem 0.9rem',
                    borderRadius: '0.25rem',
                    textDecoration: 'none',
                    fontSize: '0.85rem',
                  }}
                >
                  View in orders
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}