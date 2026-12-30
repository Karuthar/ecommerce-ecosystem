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
  errandType?: string;
  status: string;
  totalAmount: number;
  goodsAmount: number;
  deliveryFee: number;
  platformFee: number;
  isPaid: boolean;
  isDelivered: boolean;
  createdAt: string;
  pickupAddress?: string;
  destinationAddress?: string;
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

const ERRAND_TYPES: { value: string; label: string; hint: string }[] = [
  { value: 'SHOPPING', label: 'Shopping errand', hint: 'Buy items from a shop and deliver them' },
  { value: 'PICKUP', label: 'Pickup', hint: 'Pick up a person, parcel or item from A to B' },
  { value: 'DELIVERY', label: 'Delivery', hint: 'Send an item from A to B' },
  { value: 'OTHER', label: 'Other', hint: 'Anything else that needs a rider' },
];

export default function ErrandsPage() {
  const { user, loading: authLoading } = useAuth();

  const [errandType, setErrandType] = useState('SHOPPING');
  const [description, setDescription] = useState('');
  const [estimatedGoods, setEstimatedGoods] = useState('');
  const [distanceKm, setDistanceKm] = useState('0');
  const [isPeak, setIsPeak] = useState(false);
  const [pickupAddress, setPickupAddress] = useState('');
  const [destinationAddress, setDestinationAddress] = useState('');
  const [notes, setNotes] = useState('');

  const [quote, setQuote] = useState<Quote | null>(null);
  const [quoteError, setQuoteError] = useState('');

  const [errands, setErrands] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const isShopping = errandType === 'SHOPPING';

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

  useEffect(() => {
    const est = isShopping ? parseFloat(estimatedGoods) : 0;
    const goodsForQuote = isShopping ? est : 0;
    if (isShopping && (!goodsForQuote || goodsForQuote <= 0)) {
      setQuote(null);
      setQuoteError('');
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const data = await gql<{ quoteErrand: Quote }>(QUOTE_ERRAND_QUERY, {
          goodsAmount: goodsForQuote || 0,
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
  }, [estimatedGoods, distanceKm, isPeak, errandType, isShopping]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (description.trim().length < 10) {
        throw new Error('Description must be at least 10 characters');
      }
      let goodsAmount = 0;
      if (isShopping) {
        goodsAmount = parseFloat(estimatedGoods);
        if (!goodsAmount || goodsAmount <= 0) throw new Error('Shopping errands require an estimated goods amount');
      } else {
        if (pickupAddress.trim().length < 3) throw new Error('Pickup address is required');
        if (destinationAddress.trim().length < 3) throw new Error('Destination address is required');
      }
      await gql(CREATE_ERRAND_ORDER_MUTATION, {
        errandDescription: description,
        estimatedGoodsAmount: goodsAmount,
        distanceKm: parseFloat(distanceKm) || 0,
        isPeak,
        shippingAddress: null,
        notes: notes || null,
        errandType,
        pickupAddress: isShopping ? null : pickupAddress,
        destinationAddress: isShopping ? null : destinationAddress,
      });
      setDescription('');
      setEstimatedGoods('');
      setDistanceKm('0');
      setIsPeak(false);
      setPickupAddress('');
      setDestinationAddress('');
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
      <h1 style={{ marginBottom: '1.5rem' }}>Errands</h1>

      {error && (
        <div style={{ background: '#fed7d7', color: '#c53030', padding: '0.75rem', borderRadius: '0.25rem', marginBottom: '1rem' }}>
          {error}
        </div>
      )}

      <div style={{ background: 'white', borderRadius: '0.5rem', border: '1px solid #e2e8f0', padding: '1.5rem', marginBottom: '2rem' }}>
        <h2 style={{ marginBottom: '1rem', fontSize: '1.2rem' }}>Create an errand</h2>
        <form onSubmit={submit}>
          <label style={{ display: 'block', marginBottom: '0.75rem' }}>
            <span style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.25rem' }}>Errand type</span>
            <select
              value={errandType}
              onChange={(e) => setErrandType(e.target.value)}
              style={{ width: '100%', padding: '0.6rem', border: '1px solid #cbd5e0', borderRadius: '0.25rem' }}
            >
              {ERRAND_TYPES.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
            <span style={{ display: 'block', fontSize: '0.75rem', color: '#718096', marginTop: '0.25rem' }}>
              {ERRAND_TYPES.find((t) => t.value === errandType)?.hint}
            </span>
          </label>

          <label style={{ display: 'block', marginBottom: '0.75rem' }}>
            <span style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.25rem' }}>Description (min 10 chars)</span>
            <textarea
              required
              minLength={10}
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={
                isShopping
                  ? 'e.g. Buy 1 loaf of bread and 500ml milk from Naivas'
                  : 'e.g. Pick up my child from school — he is in grade 3, blue uniform'
              }
              style={{ width: '100%', padding: '0.6rem', border: '1px solid #cbd5e0', borderRadius: '0.25rem', fontFamily: 'inherit' }}
            />
          </label>

          {isShopping && (
            <label style={{ display: 'block', marginBottom: '0.75rem' }}>
              <span style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.25rem' }}>Estimated goods (KSh)</span>
              <input
                type="number"
                min="1"
                step="0.01"
                required={isShopping}
                value={estimatedGoods}
                onChange={(e) => setEstimatedGoods(e.target.value)}
                style={{ width: '100%', padding: '0.6rem', border: '1px solid #cbd5e0', borderRadius: '0.25rem' }}
              />
            </label>
          )}

          {!isShopping && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.75rem' }}>
              <label>
                <span style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.25rem' }}>From (pickup address)</span>
                <input
                  type="text"
                  required
                  value={pickupAddress}
                  onChange={(e) => setPickupAddress(e.target.value)}
                  placeholder="e.g. Naivas Westlands, Nairobi"
                  style={{ width: '100%', padding: '0.6rem', border: '1px solid #cbd5e0', borderRadius: '0.25rem' }}
                />
              </label>
              <label>
                <span style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.25rem' }}>To (destination)</span>
                <input
                  type="text"
                  required
                  value={destinationAddress}
                  onChange={(e) => setDestinationAddress(e.target.value)}
                  placeholder="e.g. Kinamba, Gilgil"
                  style={{ width: '100%', padding: '0.6rem', border: '1px solid #cbd5e0', borderRadius: '0.25rem' }}
                />
              </label>
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.75rem' }}>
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
              <span style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.25rem' }}>Notes (optional)</span>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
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
              <div style={{ fontWeight: 700, marginBottom: '0.5rem' }}>Quote — {quote.orderCategory}</div>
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
            style={{ background: '#667eea', color: 'white', border: 'none', padding: '0.75rem 1.5rem', borderRadius: '0.25rem', fontWeight: 700, cursor: 'pointer', opacity: busy ? 0.6 : 1 }}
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
                    {o.errandType || 'SHOPPING'} · {o.orderCategory} · {new Date(o.createdAt).toLocaleString()}
                  </div>
                  <div style={{ fontSize: '0.85rem', marginTop: '0.25rem' }}>{o.items[0]?.productName}</div>
                  {o.pickupAddress && (
                    <div style={{ fontSize: '0.8rem', color: '#4a5568' }}>From: {o.pickupAddress} → {o.destinationAddress}</div>
                  )}
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontWeight: 700 }}>{o.totalAmount.toFixed(2)} DEBIT</div>
                  <div style={{ fontSize: '0.8rem', color: '#718096' }}>{o.status}</div>
                  {o.escrow && <div style={{ fontSize: '0.75rem', color: '#38a169' }}>Escrow: {o.escrow.status}</div>}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.75rem', flexWrap: 'wrap' }}>
                {!o.escrow && o.status === 'PENDING' && (
                  <button onClick={() => fundEscrow(o)} disabled={busy} style={{ background: '#667eea', color: 'white', border: 'none', padding: '0.45rem 0.9rem', borderRadius: '0.25rem', fontWeight: 600, cursor: 'pointer' }}>
                    Fund escrow
                  </button>
                )}
                <Link href="/orders" style={{ background: 'white', color: '#667eea', border: '1px solid #667eea', padding: '0.45rem 0.9rem', borderRadius: '0.25rem', textDecoration: 'none', fontSize: '0.85rem' }}>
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