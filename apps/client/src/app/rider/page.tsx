'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '../../lib/auth';
import { gql } from '../../lib/api';
import {
  MY_RIDER_PROFILE_QUERY,
  REGISTER_RIDER_MUTATION,
  AVAILABLE_DELIVERIES_QUERY,
  MY_DELIVERIES_QUERY,
  CLAIM_DELIVERY_MUTATION,
  ACCEPT_DELIVERY_MUTATION,
  MARK_PICKED_UP_MUTATION,
  MARK_DELIVERED_MUTATION,
  UPGRADE_RIDER_MUTATION,
} from '../../lib/queries';

interface RiderProfile {
  id: string;
  userId: string;
  tier: string;
  vehicleType: string;
  capabilities: string[];
  isAvailable: boolean;
  rating: number;
  totalDeliveries: number;
  heldOrderCount: number;
  heldEarnings: number;
  stakeBalance: number;
  isBanned: boolean;
}

interface OrderSummary {
  id: string;
  orderNumber: string;
  orderCategory: string;
  goodsAmount: number;
  deliveryFee: number;
  distanceKm: number;
  description?: string;
}

interface Delivery {
  id: string;
  orderId: string;
  status: string;
  acceptedAt?: string;
  pickedUpAt?: string;
  deliveredAt?: string;
  createdAt: string;
  order?: OrderSummary;
}

const VEHICLES = [
  'ON_FOOT', 'BICYCLE', 'E_SCOOTER', 'MOTORCYCLE_BODA', 'KEKE', 'TUK_TUK',
  'SEDAN', 'HATCHBACK', 'OMNIVAN', 'BUS', 'PICKUP', 'LIGHT_TRUCK',
  'HEAVY_TRUCK', 'ANIMAL_CARRIER', 'REFRIGERATED_VAN',
];

export default function RiderPage() {
  const { user, loading: authLoading } = useAuth();
  const [profile, setProfile] = useState<RiderProfile | null>(null);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [available, setAvailable] = useState<Delivery[]>([]);
  const [mine, setMine] = useState<Delivery[]>([]);
  const [vehicleChoice, setVehicleChoice] = useState('BICYCLE');
  const [stakeAmount, setStakeAmount] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadAll = async () => {
    setLoading(true);
    setError('');
    try {
      const p = await gql<{ myRiderProfile: RiderProfile | null }>(MY_RIDER_PROFILE_QUERY);
      setProfile(p.myRiderProfile);
      setProfileLoaded(true);

      if (p.myRiderProfile) {
        const [a, m] = await Promise.all([
          gql<{ availableDeliveries: Delivery[] }>(AVAILABLE_DELIVERIES_QUERY),
          gql<{ myDeliveries: Delivery[] }>(MY_DELIVERIES_QUERY),
        ]);
        setAvailable(a.availableDeliveries);
        setMine(m.myDeliveries);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load rider data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading && user) loadAll();
    else if (!authLoading && !user) {
      setLoading(false);
      setProfileLoaded(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, user]);

  const register = async () => {
    setBusy(true);
    setError('');
    try {
      await gql(REGISTER_RIDER_MUTATION, { vehicleType: vehicleChoice });
      await loadAll();
    } catch (err: any) {
      setError(err.message || 'Registration failed');
    } finally {
      setBusy(false);
    }
  };

  const action = async (mutation: string, variables: Record<string, any>) => {
    setBusy(true);
    setError('');
    try {
      await gql(mutation, variables);
      await loadAll();
    } catch (err: any) {
      setError(err.message || 'Action failed');
    } finally {
      setBusy(false);
    }
  };

  const upgrade = async () => {
    const amt = parseFloat(stakeAmount);
    if (!amt || amt <= 0) {
      setError('Enter a positive stake amount');
      return;
    }
    await action(UPGRADE_RIDER_MUTATION, { stakeAmount: amt });
    setStakeAmount('');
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
      <h1 style={{ marginBottom: '1.5rem' }}>Rider Dashboard</h1>

      {error && (
        <div style={{ background: '#fed7d7', color: '#c53030', padding: '0.75rem', borderRadius: '0.25rem', marginBottom: '1rem' }}>
          {error}
        </div>
      )}

      {loading && !profileLoaded ? (
        <p>Loading...</p>
      ) : !profile ? (
        <div style={{ background: 'white', borderRadius: '0.5rem', border: '1px solid #e2e8f0', padding: '1.5rem' }}>
          <h2 style={{ marginBottom: '0.75rem', fontSize: '1.2rem' }}>Become a rider</h2>
          <p style={{ fontSize: '0.9rem', color: '#718096', marginBottom: '1rem' }}>
            Pick your vehicle type. Your capabilities will be set based on the vehicle.
          </p>
          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
            <select
              value={vehicleChoice}
              onChange={(e) => setVehicleChoice(e.target.value)}
              style={{ padding: '0.6rem', border: '1px solid #cbd5e0', borderRadius: '0.25rem' }}
            >
              {VEHICLES.map((v) => (
                <option key={v} value={v}>{v}</option>
              ))}
            </select>
            <button
              onClick={register}
              disabled={busy}
              style={{ background: '#667eea', color: 'white', border: 'none', padding: '0.6rem 1.2rem', borderRadius: '0.25rem', fontWeight: 600, cursor: 'pointer' }}
            >
              {busy ? 'Registering...' : 'Register as rider'}
            </button>
          </div>
          <p style={{ fontSize: '0.75rem', color: '#718096', marginTop: '0.75rem' }}>
            Bicycle / On foot / E-scooter → FAST_ERRAND only. Boda / Keke / Tuk-tuk → FAST_ERRAND + SHOPPING. Sedan / Van → SHOPPING + TAXI. Trucks → HEAVY_TRANSPORT.
          </p>
        </div>
      ) : (
        <>
          <section
            style={{
              background: 'white',
              borderRadius: '0.5rem',
              border: '1px solid #e2e8f0',
              padding: '1.5rem',
              marginBottom: '1.5rem',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
              gap: '1rem',
            }}
          >
            <Stat label="Tier" value={profile.tier} />
            <Stat label="Vehicle" value={profile.vehicleType} />
            <Stat label="Capabilities" value={profile.capabilities.join(', ')} />
            <Stat label="Stake balance" value={`${profile.stakeBalance.toFixed(2)} DEBIT`} />
            <Stat label="Held deliveries" value={String(profile.heldOrderCount)} />
            <Stat label="Held earnings" value={`${profile.heldEarnings.toFixed(2)} DEBIT`} />
            <Stat label="Completed deliveries" value={String(profile.totalDeliveries)} />
          </section>

          {profile.tier === 'STARTER' && (
            <section style={{ background: 'white', borderRadius: '0.5rem', border: '1px solid #e2e8f0', padding: '1.5rem', marginBottom: '1.5rem' }}>
              <h2 style={{ marginBottom: '0.5rem', fontSize: '1.1rem' }}>Upgrade to staked rider</h2>
              <p style={{ fontSize: '0.85rem', color: '#718096', marginBottom: '0.75rem' }}>
                Accumulate KSh 500 stake to unlock SHOPPING orders. Stake is not withdrawable while you remain a rider.
              </p>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <input
                  type="number"
                  min="1"
                  step="0.01"
                  placeholder="Stake amount"
                  value={stakeAmount}
                  onChange={(e) => setStakeAmount(e.target.value)}
                  style={{ flex: 1, padding: '0.5rem', border: '1px solid #cbd5e0', borderRadius: '0.25rem' }}
                />
                <button
                  onClick={upgrade}
                  disabled={busy}
                  style={{ background: '#38a169', color: 'white', border: 'none', padding: '0.5rem 1rem', borderRadius: '0.25rem', fontWeight: 600, cursor: 'pointer' }}
                >
                  Stake
                </button>
              </div>
            </section>
          )}

          <section style={{ marginBottom: '2rem' }}>
            <h2 style={{ marginBottom: '1rem', fontSize: '1.2rem' }}>Available deliveries ({available.length})</h2>
            {available.length === 0 ? (
              <p style={{ color: '#718096' }}>No deliveries available right now.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {available.map((d) => (
                  <div key={d.id} style={{ background: 'white', borderRadius: '0.5rem', border: '1px solid #e2e8f0', padding: '1rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', alignItems: 'flex-start' }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 600 }}>{d.order?.orderNumber || `Delivery ${d.id.slice(0, 8)}…`}</div>
                        <div style={{ fontSize: '0.8rem', color: '#718096', marginBottom: '0.25rem' }}>
                          {d.order?.orderCategory} · {new Date(d.createdAt).toLocaleString()}
                        </div>
                        {d.order?.description && (
                          <div style={{ fontSize: '0.85rem', marginBottom: '0.25rem' }}>{d.order.description}</div>
                        )}
                        {d.order && (
                          <div style={{ fontSize: '0.8rem', color: '#4a5568' }}>
                            Goods spend: <strong>{d.order.goodsAmount.toFixed(2)}</strong> · Delivery income: <strong>{d.order.deliveryFee.toFixed(2)}</strong> · {d.order.distanceKm.toFixed(1)} km
                          </div>
                        )}
                      </div>
                      <button
                        onClick={() => action(CLAIM_DELIVERY_MUTATION, { deliveryId: d.id })}
                        disabled={busy}
                        style={{ background: '#667eea', color: 'white', border: 'none', padding: '0.5rem 1rem', borderRadius: '0.25rem', fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap' }}
                      >
                        Claim
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section>
            <h2 style={{ marginBottom: '1rem', fontSize: '1.2rem' }}>My deliveries ({mine.length})</h2>
            {mine.length === 0 ? (
              <p style={{ color: '#718096' }}>You have not claimed any deliveries yet.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {mine.map((d) => (
                  <div key={d.id} style={{ background: 'white', borderRadius: '0.5rem', border: '1px solid #e2e8f0', padding: '1rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 600 }}>{d.order?.orderNumber || `Delivery ${d.id.slice(0, 8)}…`}</div>
                        <div style={{ fontSize: '0.8rem', color: '#718096', marginBottom: '0.25rem' }}>
                          {d.order?.orderCategory} · {d.status}
                        </div>
                        {d.order?.description && (
                          <div style={{ fontSize: '0.85rem' }}>{d.order.description}</div>
                        )}
                        {d.order && (
                          <div style={{ fontSize: '0.8rem', color: '#4a5568' }}>
                            Goods spend: <strong>{d.order.goodsAmount.toFixed(2)}</strong> · Delivery income: <strong>{d.order.deliveryFee.toFixed(2)}</strong> · {d.order.distanceKm.toFixed(1)} km
                          </div>
                        )}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.75rem', flexWrap: 'wrap' }}>
                      {d.status === 'ASSIGNED' && (
                        <button
                          onClick={() => action(ACCEPT_DELIVERY_MUTATION, { deliveryId: d.id })}
                          disabled={busy}
                          style={{ background: '#3182ce', color: 'white', border: 'none', padding: '0.45rem 0.9rem', borderRadius: '0.25rem', fontWeight: 600, cursor: 'pointer' }}
                        >
                          Accept
                        </button>
                      )}
                      {['ASSIGNED', 'ACCEPTED'].includes(d.status) && (
                        <button
                          onClick={() => action(MARK_PICKED_UP_MUTATION, { deliveryId: d.id })}
                          disabled={busy}
                          style={{ background: '#d69e2e', color: 'white', border: 'none', padding: '0.45rem 0.9rem', borderRadius: '0.25rem', fontWeight: 600, cursor: 'pointer' }}
                        >
                          Mark picked up
                        </button>
                      )}
                      {['PICKED_UP', 'IN_TRANSIT', 'ACCEPTED'].includes(d.status) && (
                        <button
                          onClick={() => action(MARK_DELIVERED_MUTATION, { deliveryId: d.id, receiptUrl: 'https://example.com/receipt' })}
                          disabled={busy}
                          style={{ background: '#38a169', color: 'white', border: 'none', padding: '0.45rem 0.9rem', borderRadius: '0.25rem', fontWeight: 600, cursor: 'pointer' }}
                        >
                          Mark delivered
                        </button>
                      )}
                      {d.status === 'DELIVERED' && (
                        <span style={{ fontSize: '0.85rem', color: '#38a169', fontWeight: 600 }}>✓ Delivered</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div style={{ fontSize: '0.75rem', color: '#718096', marginBottom: '0.25rem' }}>{label}</div>
      <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{value}</div>
    </div>
  );
}