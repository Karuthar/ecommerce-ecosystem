import type { Metadata } from 'next';
import './global.css';
import { AuthProvider } from '../lib/auth';
import Nav from './_components/Nav';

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
        <AuthProvider>
          <Nav />
          <main style={{ padding: '2rem', maxWidth: '1200px', margin: '0 auto', flex: 1 }}>
            {children}
          </main>
          <footer style={{ padding: '1rem', background: '#2d3748', color: 'white', textAlign: 'center' }}>
            <p>© 2026 FINJE E-Commerce Platform</p>
          </footer>
        </AuthProvider>
      </body>
    </html>
  );
}