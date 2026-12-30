'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '../../lib/auth';
import { gql } from '../../lib/api';
import {
  MY_PRODUCTS_QUERY,
  CREATE_PRODUCT_MUTATION,
  DELETE_PRODUCT_MUTATION,
  MY_PRODUCT_ORDERS_QUERY,
} from '../../lib/queries';

interface Product {
  id: string;
  name: string;
  description?: string;
  price: number;
  currency: string;
  category: string;
  quantity: number;
  isActive: boolean;
  createdAt: string;
}

interface ProductOrder {
  id: string;
  orderNumber: string;
  status: string;
  totalAmount: number;
  items: { id: string; productName: string; quantity: number; price: number; total: number }[];
  createdAt: string;
}

export default function SellerPage() {
  const { user, loading: authLoading } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<ProductOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState('');
  const [quantity, setQuantity] = useState('');

  const fetchAll = async () => {
    setLoading(true);
    setError('');
    try {
      const [p, o] = await Promise.all([
        gql<{ myProducts: Product[] }>(MY_PRODUCTS_QUERY),
        gql<{ myProductOrders: ProductOrder[] }>(MY_PRODUCT_ORDERS_QUERY),
      ]);
      setProducts(p.myProducts);
      setOrders(o.myProductOrders);
    } catch (err: any) {
      setError(err.message || 'Failed to load seller data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading && user) fetchAll();
    else if (!authLoading && !user) setLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, user]);

  const createProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const priceNum = parseFloat(price);
      const qtyNum = parseInt(quantity, 10);
      if (!name || !priceNum || priceNum <= 0 || !category) {
        throw new Error('Name, price and category are required');
      }
      await gql(CREATE_PRODUCT_MUTATION, {
        input: {
          name,
          description: description || null,
          price: priceNum,
          category,
          quantity: isNaN(qtyNum) ? 0 : qtyNum,
          imageUrls: [],
        },
      });
      setName('');
      setDescription('');
      setPrice('');
      setCategory('');
      setQuantity('');
      await fetchAll();
    } catch (err: any) {
      setError(err.message || 'Create failed');
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: string) => {
    if (!window.confirm('Delete this product?')) return;
    setBusy(true);
    setError('');
    try {
      await gql(DELETE_PRODUCT_MUTATION, { id });
      await fetchAll();
    } catch (err: any) {
      setError(err.message || 'Delete failed');
    } finally {
      setBusy(false);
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
  if (user.role !== 'SELLER' && user.role !== 'ADMIN') {
    return (
      <div style={{ textAlign: 'center', padding: '2rem' }}>
        <h2>Seller account required</h2>
        <p style={{ marginTop: '1rem', color: '#718096' }}>
          You are signed in as <strong>{user.role}</strong>. Only SELLER accounts can access this page.
        </p>
      </div>
    );
  }

  return (
    <div>
      <h1 style={{ marginBottom: '1.5rem' }}>Seller Dashboard</h1>

      {error && (
        <div style={{ background: '#fed7d7', color: '#c53030', padding: '0.75rem', borderRadius: '0.25rem', marginBottom: '1rem' }}>
          {error}
        </div>
      )}

      <section style={{ background: 'white', borderRadius: '0.5rem', border: '1px solid #e2e8f0', padding: '1.5rem', marginBottom: '2rem' }}>
        <h2 style={{ marginBottom: '1rem', fontSize: '1.2rem' }}>Add a product</h2>
        <form onSubmit={createProduct}>
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '0.75rem', marginBottom: '0.75rem' }}>
            <label>
              <span style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.25rem' }}>Name</span>
              <input type="text" required value={name} onChange={(e) => setName(e.target.value)} style={{ width: '100%', padding: '0.5rem', border: '1px solid #cbd5e0', borderRadius: '0.25rem' }} />
            </label>
            <label>
              <span style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.25rem' }}>Category</span>
              <input type="text" required value={category} onChange={(e) => setCategory(e.target.value)} placeholder="e.g. Food" style={{ width: '100%', padding: '0.5rem', border: '1px solid #cbd5e0', borderRadius: '0.25rem' }} />
            </label>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '0.75rem', marginBottom: '0.75rem' }}>
            <label>
              <span style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.25rem' }}>Description</span>
              <input type="text" value={description} onChange={(e) => setDescription(e.target.value)} style={{ width: '100%', padding: '0.5rem', border: '1px solid #cbd5e0', borderRadius: '0.25rem' }} />
            </label>
            <label>
              <span style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.25rem' }}>Price (KSh)</span>
              <input type="number" min="0.01" step="0.01" required value={price} onChange={(e) => setPrice(e.target.value)} style={{ width: '100%', padding: '0.5rem', border: '1px solid #cbd5e0', borderRadius: '0.25rem' }} />
            </label>
            <label>
              <span style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.25rem' }}>Stock</span>
              <input type="number" min="0" step="1" value={quantity} onChange={(e) => setQuantity(e.target.value)} style={{ width: '100%', padding: '0.5rem', border: '1px solid #cbd5e0', borderRadius: '0.25rem' }} />
            </label>
          </div>
          <button type="submit" disabled={busy} style={{ background: '#667eea', color: 'white', border: 'none', padding: '0.6rem 1.2rem', borderRadius: '0.25rem', fontWeight: 600, cursor: 'pointer' }}>
            {busy ? 'Creating...' : 'Create product'}
          </button>
        </form>
      </section>

      <section style={{ marginBottom: '2rem' }}>
        <h2 style={{ marginBottom: '1rem', fontSize: '1.2rem' }}>My products ({products.length})</h2>
        {loading ? (
          <p>Loading...</p>
        ) : products.length === 0 ? (
          <p style={{ color: '#718096' }}>No products yet. Add one above.</p>
        ) : (
          <div style={{ background: 'white', borderRadius: '0.5rem', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
            {products.map((p) => (
              <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.75rem 1rem', borderBottom: '1px solid #edf2f7', gap: '1rem', alignItems: 'center' }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600 }}>{p.name}</div>
                  <div style={{ fontSize: '0.8rem', color: '#718096' }}>{p.category} · {p.price.toFixed(2)} {p.currency} · {p.quantity} in stock</div>
                </div>
                <button onClick={() => remove(p.id)} disabled={busy} style={{ background: 'transparent', border: '1px solid #e53e3e', color: '#e53e3e', padding: '0.35rem 0.8rem', borderRadius: '0.25rem', cursor: 'pointer', fontSize: '0.85rem' }}>
                  Delete
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 style={{ marginBottom: '1rem', fontSize: '1.2rem' }}>Orders containing my products ({orders.length})</h2>
        {orders.length === 0 ? (
          <p style={{ color: '#718096' }}>No orders yet.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {orders.map((o) => (
              <div key={o.id} style={{ background: 'white', borderRadius: '0.5rem', border: '1px solid #e2e8f0', padding: '1rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem' }}>
                  <div>
                    <div style={{ fontWeight: 600 }}>{o.orderNumber}</div>
                    <div style={{ fontSize: '0.8rem', color: '#718096' }}>{o.status} · {new Date(o.createdAt).toLocaleString()}</div>
                  </div>
                  <div style={{ textAlign: 'right', fontWeight: 700 }}>{o.totalAmount.toFixed(2)} DEBIT</div>
                </div>
                <div style={{ marginTop: '0.5rem', fontSize: '0.85rem' }}>
                  {o.items.map((it) => (
                    <div key={it.id}>• {it.productName} × {it.quantity} — {it.total.toFixed(2)}</div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}