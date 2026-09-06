import type { Metadata } from 'next';
import './global.css';

export const metadata: Metadata = {
  title: 'Admin Dashboard - FINJE E-Commerce',
  description: 'Manage your e-commerce platform',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <div className="admin-container">
          <header className="admin-header">
            <h1>🛒 FINJE Admin</h1>
            <nav>
              <a href="/admin">Dashboard</a>
              <a href="/admin/orders">Orders</a>
              <a href="/admin/products">Products</a>
              <a href="/admin/users">Users</a>
            </nav>
          </header>
          <main className="admin-main">
            {children}
          </main>
          <footer className="admin-footer">
            <p>© 2026 FINJE E-Commerce Platform</p>
          </footer>
        </div>
      </body>
    </html>
  );
}