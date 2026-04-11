import '../styles/globals.css';
import { AuthProvider } from '../lib/AuthContext';
import { ThemeProvider } from '../lib/ThemeContext';
import { SocketProvider } from '../lib/SocketContext';
import { Toaster } from 'react-hot-toast';
import Head from 'next/head';

export default function App({ Component, pageProps }) {
  return (
    <ThemeProvider>
      <AuthProvider>
        <SocketProvider>
          <Head>
            <title>Campus Connect | FCRIT</title>
            <meta name="description" content="Campus Connect — Academic portal for FCRIT students" />
            <link rel="icon" href="/fcrit-logo.png" />
            <link rel="preconnect" href="https://fonts.googleapis.com" />
            <link
              href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Playfair+Display:wght@400;500;600;700&display=swap"
              rel="stylesheet"
            />
          </Head>
          <Component {...pageProps} />
          <Toaster
            position="top-right"
            toastOptions={{
              style: {
                background: 'var(--card)',
                color: 'var(--text)',
                border: '1px solid var(--border)',
                fontFamily: 'Inter, sans-serif',
                fontSize: '13px',
                boxShadow: 'var(--shadow-lg)',
              },
            }}
          />
        </SocketProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
