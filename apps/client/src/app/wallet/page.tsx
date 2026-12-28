'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '../../lib/auth';
import { gql } from '../../lib/api';
import { Wallet, Transaction } from '../../lib/types';

const WALLET_QUERY = `
  query MyWallet {
    myWallet {
      id balance loyaltyBalance buyerStakeBalance voucherBalance currency isActive
    }
    myTransactions {
      id type amount description status createdAt
    }
  }
`;

const FUND_MUTATION = `
  mutation FundWallet($amount: Float!, $description: String) {
    fundWallet(amount: $amount, description: $description) {
      id balance loyaltyBalance buyerStakeBalance voucherBalance
    }
  }
`;

const REDEEM_MUTATION = `
  mutation RedeemVoucher($amount: Float!, $referenceId: String) {
    redeemVoucher(amount: $amount, referenceId: $referenceId) {
      id balance voucherBalance
    }
  }
`;

export default function WalletPage() {
  const { user, loading: authLoading } = useAuth();
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [fundAmount, setFundAmount] = useState('');
  const [redeemAmount, setRedeemAmount] = useState('');
  const [busy, setBusy] = useState(false);

  const fetchWallet = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await gql<{ myWallet: Wallet; myTransactions: Transaction[] }>(WALLET_QUERY);
      setWallet(data.myWallet);
      setTransactions(data.myTransactions);
    } catch (err: any) {
      setError(err.message || 'Failed to load wallet');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading && user) {
      fetchWallet();
    } else if (!authLoading && !user) {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, user]);

  const handleFund = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const amt = parseFloat(fundAmount);
      if (!amt || amt <= 0) throw new Error('Enter a positive amount');
      await gql(FUND_MUTATION, { amount: amt, description: 'Wallet funding (dev)' });
      setFundAmount('');
      await fetchWallet();
    } catch (err: any) {
      setError(err.message || 'Funding failed');
    } finally {
      setBusy(false);
    }
  };

  const handleRedeem = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const amt = parseFloat(redeemAmount);
      if (!amt || amt <= 0) throw new Error('Enter a positive amount');
      await gql(REDEEM_MUTATION, { amount: amt, referenceId: 'manual-redeem' });
      setRedeemAmount('');
      await fetchWallet();
    } catch (err: any) {
      setError(err.message || 'Redeem failed');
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
          <Link href="/login" style={{ color: '#667eea' }}>Go to login</Link>
        </p>
      </div>
    );
  }

  return (
    <div>
      <h1 style={{ marginBottom: '1.5rem' }}>My Wallet</h1>

      {error && (
        <div style={{ background: '#fed7d7', color: '#c53030', padding: '0.75rem', borderRadius: '0.25rem', marginBottom: '1rem' }}>
          {error}
        </div>
      )}

      {loading && !wallet ? (
        <p>Loading wallet...</p>
      ) : wallet ? (
        <>
          <section
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '1rem',
              marginBottom: '2rem',
            }}
          >
            <StatCard label="Available balance" value={wallet.balance} currency={wallet.currency} highlight />
            <StatCard label="Loyalty balance" value={wallet.loyaltyBalance} currency={wallet.currency} />
            <StatCard label="Buyer stake" value={wallet.buyerStakeBalance} currency={wallet.currency} />
            <StatCard label="Voucher balance" value={wallet.voucherBalance} currency={wallet.currency} />
          </section>

          <section
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
              gap: '1rem',
              marginBottom: '2rem',
            }}
          >
            <div style={{ background: 'white', padding: '1.5rem', borderRadius: '0.5rem', border: '1px solid #e2e8f0' }}>
              <h3 style={{ marginBottom: '1rem' }}>Fund wallet (dev)</h3>
              <form onSubmit={handleFund} style={{ display: 'flex', gap: '0.5rem' }}>
                <input
                  type="number"
                  min="1"
                  step="0.01"
                  placeholder="Amount"
                  value={fundAmount}
                  onChange={(e) => setFundAmount(e.target.value)}
                  style={{ flex: 1, padding: '0.5rem', border: '1px solid #cbd5e0', borderRadius: '0.25rem' }}
                />
                <button
                  type="submit"
                  disabled={busy}
                  style={{ background: '#48bb78', color: 'white', border: 'none', padding: '0.5rem 1rem', borderRadius: '0.25rem', fontWeight: 600, cursor: 'pointer' }}
                >
                  Fund
                </button>
              </form>
            </div>
            <div style={{ background: 'white', padding: '1.5rem', borderRadius: '0.5rem', border: '1px solid #e2e8f0' }}>
              <h3 style={{ marginBottom: '1rem' }}>Redeem voucher</h3>
              <form onSubmit={handleRedeem} style={{ display: 'flex', gap: '0.5rem' }}>
                <input
                  type="number"
                  min="1"
                  step="0.01"
                  placeholder="Amount"
                  value={redeemAmount}
                  onChange={(e) => setRedeemAmount(e.target.value)}
                  style={{ flex: 1, padding: '0.5rem', border: '1px solid #cbd5e0', borderRadius: '0.25rem' }}
                />
                <button
                  type="submit"
                  disabled={busy}
                  style={{ background: '#ed8936', color: 'white', border: 'none', padding: '0.5rem 1rem', borderRadius: '0.25rem', fontWeight: 600, cursor: 'pointer' }}
                >
                  Redeem
                </button>
              </form>
              <p style={{ fontSize: '0.8rem', color: '#718096', marginTop: '0.5rem' }}>
                Voucher balance is converted to your available balance.
              </p>
            </div>
          </section>

          <section>
            <h2 style={{ marginBottom: '1rem' }}>Recent transactions</h2>
            {transactions.length === 0 ? (
              <p style={{ color: '#718096' }}>No transactions yet.</p>
            ) : (
              <div style={{ background: 'white', borderRadius: '0.5rem', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
                {transactions.map((t) => (
                  <div
                    key={t.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '0.75rem 1rem',
                      borderBottom: '1px solid #edf2f7',
                      gap: '1rem',
                    }}
                  >
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{t.type}</div>
                      <div style={{ fontSize: '0.8rem', color: '#718096' }}>{t.description}</div>
                    </div>
                    <div style={{ textAlign: 'right', fontSize: '0.9rem' }}>
                      <div style={{ fontWeight: 700 }}>{t.amount} {wallet.currency}</div>
                      <div style={{ fontSize: '0.75rem', color: '#718096' }}>{t.status}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      ) : (
        <p>No wallet data.</p>
      )}
    </div>
  );
}

function StatCard({ label, value, currency, highlight }: { label: string; value: number; currency: string; highlight?: boolean }) {
  return (
    <div
      style={{
        background: highlight ? '#667eea' : 'white',
        color: highlight ? 'white' : '#2d3748',
        padding: '1.25rem',
        borderRadius: '0.5rem',
        border: highlight ? 'none' : '1px solid #e2e8f0',
      }}
    >
      <div style={{ fontSize: '0.8rem', opacity: 0.8, marginBottom: '0.5rem' }}>{label}</div>
      <div style={{ fontSize: '1.6rem', fontWeight: 700 }}>
        {Number(value).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
      </div>
      <div style={{ fontSize: '0.75rem', opacity: 0.7 }}>{currency}</div>
    </div>
  );
}