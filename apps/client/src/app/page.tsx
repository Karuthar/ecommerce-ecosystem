'use client';

import Link from 'next/link';
import { useAuth } from '../lib/auth';

export default function HomePage() {
  const { user } = useAuth();

  return (
    <div>
      <section
        style={{
          textAlign: 'center',
          padding: '3rem 1rem',
          background: 'linear-gradient(135deg, #667eea, #764ba2)',
          color: 'white',
          borderRadius: '0.5rem',
          marginBottom: '2rem',
        }}
      >
        <h1 style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>Shop with confidence</h1>
        <p style={{ fontSize: '1.1rem', opacity: 0.9, maxWidth: '700px', margin: '0 auto 2rem' }}>
          FINJE is a complete e-commerce ecosystem with escrow protection, verified delivery
          partners, and instant local shopping — for shoppers, sellers, and riders.
        </p>
        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link
            href="/shop"
            style={{
              background: 'white',
              color: '#667eea',
              padding: '0.75rem 1.5rem',
              borderRadius: '0.25rem',
              textDecoration: 'none',
              fontWeight: 700,
            }}
          >
            🛍️ Start shopping
          </Link>
          {!user && (
            <Link
              href="/register"
              style={{
                background: 'rgba(255,255,255,0.2)',
                color: 'white',
                padding: '0.75rem 1.5rem',
                borderRadius: '0.25rem',
                textDecoration: 'none',
                fontWeight: 700,
                border: '1px solid white',
              }}
            >
              👤 Create account
            </Link>
          )}
          {user && (
            <Link
              href="/wallet"
              style={{
                background: 'rgba(255,255,255,0.2)',
                color: 'white',
                padding: '0.75rem 1.5rem',
                borderRadius: '0.25rem',
                textDecoration: 'none',
                fontWeight: 700,
                border: '1px solid white',
              }}
            >
              💰 My wallet
            </Link>
          )}
        </div>
      </section>

      <section
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: '1rem',
        }}
      >
        <FeatureCard
          emoji="🛍️"
          title="Shop everything"
          text="Browse products from verified sellers, or send an errand to a local shop."
        />
        <FeatureCard
          emoji="🔒"
          title="Escrow protected"
          text="Your money is held safely until delivery is confirmed. No surprises."
        />
        <FeatureCard
          emoji="🛵"
          title="Local riders"
          text="Independent delivery partners pick up and deliver — earn on every trip."
        />
        <FeatureCard
          emoji="🏪"
          title="Sell with us"
          text="Create a storefront, list products, and get paid when orders complete."
        />
      </section>
    </div>
  );
}

function FeatureCard({ emoji, title, text }: { emoji: string; title: string; text: string }) {
  return (
    <div
      style={{
        background: 'white',
        padding: '1.5rem',
        borderRadius: '0.5rem',
        border: '1px solid #e2e8f0',
        boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
      }}
    >
      <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>{emoji}</div>
      <h3 style={{ marginBottom: '0.5rem' }}>{title}</h3>
      <p style={{ color: '#4a5568', fontSize: '0.9rem' }}>{text}</p>
    </div>
  );
}