'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '../../lib/auth';
import { gql } from '../../lib/api';
import {
  MY_ORDERS_QUERY,
  CREATE_MARKETPLACE_ESCROW_MUTATION,
  CREATE_ERRAND_ESCROW_MUTATION,
  ISSUE_INVOICE_MUTATION,
  ACKNOWLEDGE_INVOICE_MUTATION,
  RELEASE_SELLER_AND_PLATFORM_MUTATION,
  CONFIRM_DELIVERY_MUTATION,
  DISPUTE_ESCROW_MUTATION,
} from '../../lib/queries';

interface Escrow {
  id: string;
  status: string;
  totalAmount: number;
  buyerLoyalty?: number;
  riderPayoutBase?: number;
}

interface Delivery {
  id: string;
  status: string;
  riderId?: string;
}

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
  escrow?: Escrow;
  delivery?: Delivery;
}

export default function OrdersPage() {
  const { user, loading: authLoading } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const fetchOrders = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await gql<{ myOrders: Order[] }>(MY_ORDERS_QUERY);
      setOrders(data.myOrders);
    } catch (err: any) {
      setError(err.message || 'Failed to load orders');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading && user) fetchOrders();
    else if (!authLoading && !user) setLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, user]);

  const runMutation = async (mutation: string, variables: Record<string, any>, orderId: string) => {
    setBusyId(orderId);
    setError('');
    try {
      await gql(mutation, variables);
      await fetchOrders();
    } catch (err: any) {
      setError(err.message || 'Action failed');
    } finally {
      setBusyId(null);
    }
  };

  const fundEscrow = (order: Order) => {
    const m = order.orderType === 'ERRAND' ? CREATE_ERRAND_ESCROW_MUTATION : CREATE_MARKETPLACE_ESCROW_MUTATION;
    return runMutation(m, { orderId: order.id }, order.id);
  };

  const issueInvoice = (order: Order) =>
    runMutation(
      ISSUE_INVOICE_MUTATION,
      { escrowId: order.escrow!.id, goodsAmount: order.goodsAmount, deliveryFee: order.deliveryFee },
      order.id,
    );

  const acknowledgeInvoice = (order: Order) =>
    runMutation(ACKNOWLEDGE_INVOICE_MUTATION, { escrowId: order.escrow!.id }, order.id);

  const releaseSellerAndPlatform = (order: Order) =>
    runMutation(RELEASE_SELLER_AND_PLATFORM_MUTATION, { escrowId: order.escrow!.id }, order.id);

  const confirmDelivery = (order: Order) =>
    runMutation(CONFIRM_DELIVERY_MUTATION, { escrowId: order.escrow!.id }, order.id);

  const dispute = (order: Order) => {
    const reason = window.prompt('Reason for dispute?');
    if (!reason) return;
    return runMutation(DISPUTE_ESCROW_MUTATION, { escrowId: order.escrow!.id, reason }, order.id);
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
      <h1 style={{ marginBottom: '1.5rem' }}>My Orders</h1>

      {error && (
        <div style={{ background: '#fed7d7', color: '#c53030', padding: '0.75rem', borderRadius: '0.25rem', marginBottom: '1rem' }}>
          {error}
        </div>
      )}

      {loading ? (
        <p>Loading orders...</p>
      ) : orders.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '2rem', color: '#718096' }}>
          <p>You have no orders yet.</p>
          <Link href="/shop" style={{ display: 'inline-block', marginTop: '1rem', background: '#667eea', color: 'white', padding: '0.6rem 1.2rem', borderRadius: '0.25rem', textDecoration: 'none', fontWeight: 600 }}>
            Start shopping
          </Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {orders.map((o) => (
            <div key={o.id} style={{ background: 'white', borderRadius: '0.5rem', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
              <div
                onClick={() => setExpandedId(expandedId === o.id ? null : o.id)}
                style={{ padding: '1rem', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}
              >
                <div>
                  <div style={{ fontWeight: 600 }}>{o.orderNumber}</div>
                  <div style={{ fontSize: '0.8rem', color: '#718096' }}>
                    {o.orderCategory} · {o.orderType} · {new Date(o.createdAt).toLocaleString()}
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontWeight: 700 }}>{o.totalAmount.toFixed(2)} DEBIT</div>
                  <div style={{ fontSize: '0.8rem', color: '#718096' }}>{o.status}</div>
                </div>
              </div>

              {expandedId === o.id && (
                <div style={{ padding: '1rem', borderTop: '1px solid #edf2f7', background: '#f7fafc' }}>
                  <div style={{ marginBottom: '1rem' }}>
                    <h4 style={{ marginBottom: '0.5rem' }}>Items</h4>
                    {o.items.map((it) => (
                      <div key={it.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', marginBottom: '0.25rem' }}>
                        <span>{it.productName} × {it.quantity}</span>
                        <span>{it.total.toFixed(2)} DEBIT</span>
                      </div>
                    ))}
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '0.5rem', marginBottom: '1rem', fontSize: '0.85rem' }}>
                    <div>Goods: <strong>{o.goodsAmount.toFixed(2)}</strong></div>
                    <div>Delivery: <strong>{o.deliveryFee.toFixed(2)}</strong></div>
                    <div>Platform: <strong>{o.platformFee.toFixed(2)}</strong></div>
                    <div>Total: <strong>{o.totalAmount.toFixed(2)}</strong></div>
                  </div>

                  <div style={{ fontSize: '0.85rem', marginBottom: '1rem' }}>
                    <div>Paid: <strong>{o.isPaid ? '✅' : '❌'}</strong></div>
                    <div>Delivered: <strong>{o.isDelivered ? '✅' : '❌'}</strong></div>
                    {o.escrow && <div>Escrow: <strong>{o.escrow.status}</strong> ({o.escrow.totalAmount.toFixed(2)})</div>}
                    {o.delivery && <div>Delivery: <strong>{o.delivery.status}</strong></div>}
                  </div>

                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    {!o.escrow && o.status === 'PENDING' && (
                      <button onClick={() => fundEscrow(o)} disabled={busyId === o.id} style={{ background: '#667eea', color: 'white', border: 'none', padding: '0.5rem 1rem', borderRadius: '0.25rem', fontWeight: 600, cursor: 'pointer' }}>
                        Fund escrow
                      </button>
                    )}
                    {o.escrow && o.escrow.status === 'FUNDED' && o.delivery?.status === 'DELIVERED' && (
                      <button onClick={() => issueInvoice(o)} disabled={busyId === o.id} style={{ background: '#805ad5', color: 'white', border: 'none', padding: '0.5rem 1rem', borderRadius: '0.25rem', fontWeight: 600, cursor: 'pointer' }}>
                        Issue invoice
                      </button>
                    )}
                    {o.escrow && o.escrow.status === 'INVOICED' && (
                      <button onClick={() => acknowledgeInvoice(o)} disabled={busyId === o.id} style={{ background: '#dd6b20', color: 'white', border: 'none', padding: '0.5rem 1rem', borderRadius: '0.25rem', fontWeight: 600, cursor: 'pointer' }}>
                        Acknowledge invoice
                      </button>
                    )}
                    {o.escrow && o.escrow.status === 'ACKNOWLEDGED' && (
                      <button onClick={() => releaseSellerAndPlatform(o)} disabled={busyId === o.id} style={{ background: '#38a169', color: 'white', border: 'none', padding: '0.5rem 1rem', borderRadius: '0.25rem', fontWeight: 600, cursor: 'pointer' }}>
                        Release seller + platform
                      </button>
                    )}
                    {o.escrow && o.delivery?.status === 'DELIVERED' && o.escrow.status !== 'RELEASED' && (
                      <button onClick={() => confirmDelivery(o)} disabled={busyId === o.id} style={{ background: '#3182ce', color: 'white', border: 'none', padding: '0.5rem 1rem', borderRadius: '0.25rem', fontWeight: 600, cursor: 'pointer' }}>
                        Confirm delivery
                      </button>
                    )}
                    {o.escrow && ['FUNDED', 'INVOICED', 'ACKNOWLEDGED'].includes(o.escrow.status) && (
                      <button onClick={() => dispute(o)} disabled={busyId === o.id} style={{ background: 'white', color: '#e53e3e', border: '1px solid #e53e3e', padding: '0.5rem 1rem', borderRadius: '0.25rem', cursor: 'pointer' }}>
                        Dispute
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}