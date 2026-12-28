'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '../../lib/auth';
import { gql } from '../../lib/api';
import { PRODUCTS_QUERY, ADD_TO_CART_MUTATION } from '../../lib/queries';

interface Product {
  id: string;
  name: string;
  description?: string;
  price: number;
  currency: string;
  category: string;
  quantity: number;
  imageUrls: string[];
}

export default function ShopPage() {
  const { user } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [busyProductId, setBusyProductId] = useState<string | null>(null);
  const [toast, setToast] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const data = await gql<{ products: Product[] }>(PRODUCTS_QUERY);
        setProducts(data.products);
      } catch (err: any) {
        setError(err.message || 'Failed to load products');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const categories = Array.from(new Set(products.map((p) => p.category))).sort();

  const filtered = products.filter((p) => {
    const matchesSearch =
      !search ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      (p.description || '').toLowerCase().includes(search.toLowerCase());
    const matchesCategory = !category || p.category === category;
    return matchesSearch && matchesCategory && p.quantity > 0;
  });

  const addToCart = async (product: Product) => {
    if (!user) {
      window.location.href = '/login';
      return;
    }
    setBusyProductId(product.id);
    setError('');
    try {
      await gql(ADD_TO_CART_MUTATION, { productId: product.id, quantity: 1 });
      setToast(`${product.name} added to cart`);
      setTimeout(() => setToast(''), 2500);
    } catch (err: any) {
      setError(err.message || 'Failed to add to cart');
    } finally {
      setBusyProductId(null);
    }
  };

  return (
    <div>
      <h1 style={{ marginBottom: '1.5rem' }}>Shop</h1>

      {toast && (
        <div
          style={{
            background: '#c6f6d5',
            color: '#276749',
            padding: '0.75rem',
            borderRadius: '0.25rem',
            marginBottom: '1rem',
          }}
        >
          {toast}
        </div>
      )}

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

      <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
        <input
          type="text"
          placeholder="Search products..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{
            flex: 1,
            minWidth: '200px',
            padding: '0.6rem',
            border: '1px solid #cbd5e0',
            borderRadius: '0.25rem',
          }}
        />
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          style={{
            padding: '0.6rem',
            border: '1px solid #cbd5e0',
            borderRadius: '0.25rem',
          }}
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        {user && (
          <Link
            href="/cart"
            style={{
              background: '#667eea',
              color: 'white',
              padding: '0.6rem 1rem',
              borderRadius: '0.25rem',
              textDecoration: 'none',
              fontWeight: 600,
            }}
          >
            View cart
          </Link>
        )}
      </div>

      {loading ? (
        <p>Loading products...</p>
      ) : filtered.length === 0 ? (
        <p style={{ color: '#718096' }}>No products match your search.</p>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
            gap: '1rem',
          }}
        >
          {filtered.map((p) => (
            <div
              key={p.id}
              style={{
                background: 'white',
                borderRadius: '0.5rem',
                border: '1px solid #e2e8f0',
                padding: '1rem',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              {p.imageUrls && p.imageUrls.length > 0 ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={p.imageUrls[0]}
                  alt={p.name}
                  style={{
                    width: '100%',
                    height: '140px',
                    objectFit: 'cover',
                    borderRadius: '0.25rem',
                    marginBottom: '0.75rem',
                  }}
                />
              ) : (
                <div
                  style={{
                    width: '100%',
                    height: '140px',
                    background: '#edf2f7',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: '0.25rem',
                    marginBottom: '0.75rem',
                    color: '#a0aec0',
                    fontSize: '2rem',
                  }}
                >
                  🛍️
                </div>
              )}
              <div style={{ fontSize: '0.75rem', color: '#718096', marginBottom: '0.25rem' }}>
                {p.category}
              </div>
              <h3 style={{ marginBottom: '0.25rem', fontSize: '1.05rem' }}>{p.name}</h3>
              {p.description && (
                <p style={{ color: '#4a5568', fontSize: '0.85rem', marginBottom: '0.5rem' }}>
                  {p.description}
                </p>
              )}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginTop: 'auto',
                }}
              >
                <div style={{ fontWeight: 700, fontSize: '1.1rem' }}>
                  {p.price.toFixed(2)} {p.currency}
                </div>
                <div style={{ fontSize: '0.75rem', color: '#718096' }}>
                  {p.quantity} in stock
                </div>
              </div>
              <button
                onClick={() => addToCart(p)}
                disabled={busyProductId === p.id}
                style={{
                  marginTop: '0.75rem',
                  background: '#667eea',
                  color: 'white',
                  border: 'none',
                  padding: '0.55rem',
                  borderRadius: '0.25rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  opacity: busyProductId === p.id ? 0.6 : 1,
                }}
              >
                {busyProductId === p.id ? 'Adding...' : 'Add to cart'}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}