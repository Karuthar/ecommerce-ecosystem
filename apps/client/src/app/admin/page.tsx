'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '../../lib/auth';
import { gql } from '../../lib/api';
import {
  PLATFORM_STATS_QUERY,
  ALL_USERS_QUERY,
  DISPUTED_ESCROWS_QUERY,
  RESOLVE_DISPUTE_MUTATION,
} from '../../lib/queries';

interface PlatformStats {
  totalUsers: number;
  totalSellers: number;
  totalRiders: number;
  totalOrders: number;
  completedOrders: number;
  totalEscrows: number;
  disputedEscrows: number;
  totalPlatformFeesCollected: number;
  totalEscrowVolume: number;
  lossReserveBalance: number;
}

interface AdminUser {
  id: string;
  email: string;
  username: string;
  role: string;
  isActive: boolean;
  isKYCVerified: boolean;
  createdAt: string;
}

interface DisputedEscrow {
  id: string;
  orderId: string;
  buyerId: string;
  totalAmount: number;
  status: string;
  disputedAt?: string;
  resolvedAt?: string;
}

export default function AdminPage() {
  const { user, loading: authLoading } = useAuth();
  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [disputed, setDisputed] = useState<DisputedEscrow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const fetchAll = async () => {
    setLoading(true);
    setError('');
    try {
      const [s, u, d] = await Promise.all([
        gql<{ platformStats: PlatformStats }>(PLATFORM_STATS_QUERY),
        gql<{ allUsers: AdminUser[] }>(ALL_USERS_QUERY),
        gql<{ disputedEscrows: DisputedEscrow[] }>(DISPUTED_ESCROWS_QUERY),
      ]);
      setStats(s.platformStats);
      setUsers(u.allUsers);
      setDisputed(d.disputedEscrows);
    } catch (err: any) {
      setError(err.message || 'Admin data failed to load');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading && user && user.role === 'ADMIN') fetchAll();
    else if (!authLoading) setLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, user]);

  const resolve = async (escrowId: string, refundBuyer: boolean) => {
    setBusyId(escrowId);
    setError('');
    try {
      await gql(RESOLVE_DISPUTE_MUTATION, { escrowId, refundBuyer });
      await fetchAll();
    } catch (err: any) {
      setError(err.message || 'Resolve failed');
    } finally {
      setBusyId(null);
    }
  };

  if (authLoading) return <p>Loading...</p>;
  if (!user) {
    return (
      <div style={{ textAlign: 'center', padding: '2rem' }}>
        <h2>Please log in</h2>
        <p style={{ marginTop: '1rem' }}><Link href="/login" style={{ color: '#667eea' }}>Login</Link></p>
      </div>
    );
  }
  if (user.role !== 'ADMIN') {
    return (
      <div style={{ textAlign: 'center', padding: '2rem' }}>
        <h2>Admin access required</h2>
        <p style={{ marginTop: '1rem', color: '#718096' }}>
          You are signed in as <strong>{user.role}</strong>.
        </p>
      </div>
    );
  }

  return (
    <div>
      <h1 style={{ marginBottom: '1.5rem' }}>Admin Dashboard</h1>

      {error && (
        <div style={{ background: '#fed7d7', color: '#c53030', padding: '0.75rem', borderRadius: '0.25rem', marginBottom: '1rem' }}>
          {error}
        </div>
      )}

      {loading && !stats ? (
        <p>Loading...</p>
      ) : stats ? (
        <>
          <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
            <StatCard label="Total users" value={String(stats.totalUsers)} />
            <StatCard label="Sellers" value={String(stats.totalSellers)} />
            <StatCard label="Riders" value={String(stats.totalRiders)} />
            <StatCard label="Orders" value={String(stats.totalOrders)} />
            <StatCard label="Completed" value={String(stats.completedOrders)} />
            <StatCard label="Escrows" value={String(stats.totalEscrows)} />
            <StatCard label="Disputed" value={String(stats.disputedEscrows)} highlight={stats.disputedEscrows > 0} />
            <StatCard label="Fees collected" value={`${stats.totalPlatformFeesCollected.toFixed(2)}`} />
            <StatCard label="Escrow volume" value={`${stats.totalEscrowVolume.toFixed(2)}`} />
            <StatCard label="Loss reserve" value={`${stats.lossReserveBalance.toFixed(2)}`} />
          </section>

          <section style={{ marginBottom: '2rem' }}>
            <h2 style={{ marginBottom: '1rem', fontSize: '1.2rem' }}>Disputed escrows ({disputed.length})</h2>
            {disputed.length === 0 ? (
              <p style={{ color: '#718096' }}>No disputes open.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {disputed.map((d) => (
                  <div key={d.id} style={{ background: 'white', borderRadius: '0.5rem', border: '1px solid #e2e8f0', padding: '1rem' }}>
                    <div style={{ fontWeight: 600 }}>Escrow {d.id.slice(0, 8)}… · Order {d.orderId.slice(0, 8)}…</div>
                    <div style={{ fontSize: '0.85rem', color: '#718096' }}>Amount: {d.totalAmount.toFixed(2)} · Buyer {d.buyerId.slice(0, 8)}…</div>
                    <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.75rem' }}>
                      <button onClick={() => resolve(d.id, true)} disabled={busyId === d.id} style={{ background: '#38a169', color: 'white', border: 'none', padding: '0.45rem 0.9rem', borderRadius: '0.25rem', fontWeight: 600, cursor: 'pointer' }}>
                        Refund buyer
                      </button>
                      <button onClick={() => resolve(d.id, false)} disabled={busyId === d.id} style={{ background: '#3182ce', color: 'white', border: 'none', padding: '0.45rem 0.9rem', borderRadius: '0.25rem', fontWeight: 600, cursor: 'pointer' }}>
                        Release to seller
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section>
            <h2 style={{ marginBottom: '1rem', fontSize: '1.2rem' }}>All users ({users.length})</h2>
            <div style={{ background: 'white', borderRadius: '0.5rem', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
              {users.map((u) => (
                <div key={u.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.6rem 1rem', borderBottom: '1px solid #edf2f7', fontSize: '0.85rem' }}>
                  <div>
                    <strong>{u.username}</strong> · {u.email}
                  </div>
                  <div>
                    <span style={{ background: '#edf2f7', padding: '0.15rem 0.5rem', borderRadius: '0.25rem', fontSize: '0.75rem' }}>{u.role}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </>
      ) : (
        <p>No data.</p>
      )}
    </div>
  );
}

function StatCard({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div style={{ background: highlight ? '#fed7d7' : 'white', padding: '1rem', borderRadius: '0.5rem', border: '1px solid #e2e8f0' }}>
      <div style={{ fontSize: '0.75rem', color: '#718096', marginBottom: '0.25rem' }}>{label}</div>
      <div style={{ fontSize: '1.4rem', fontWeight: 700 }}>{value}</div>
    </div>
  );
}