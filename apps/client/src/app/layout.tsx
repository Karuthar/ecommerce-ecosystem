import type { Metadata } from 'next';
import './global.css';

export const metadata: Metadata = {
  title: 'FINJE E-Commerce',
  description: 'Shop with confidence on FINJE',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <header style={{ padding: '1rem', background: '#667eea', color: 'white' }}>
          <h1>🛒 FINJE Shop</h1>
        </header>
        <main style={{ padding: '2rem', maxWidth: '1200px', margin: '0 auto' }}>
          {children}
        </main>
        <footer style={{ padding: '1rem', background: '#2d3748', color: 'white', textAlign: 'center' }}>
          <p>© 2026 FINJE E-Commerce Platform</p>
        </footer>
      </body>
    </html>
  );
}
