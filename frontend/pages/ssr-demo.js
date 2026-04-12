import AppLayout from '../components/layout/AppLayout';

// Server-Side Rendering example using getServerSideProps
// This function runs on the server on every request, fetches data,
// and passes it as props to the page component before sending HTML to the client.
export async function getServerSideProps() {
  const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
  let healthData = null;
  let error = null;

  try {
    const res = await fetch(`${apiBase}/health`);
    if (res.ok) healthData = await res.json();
    else error = `API returned ${res.status}`;
  } catch (e) {
    error = e.message;
  }

  return {
    props: {
      healthData,
      error,
      renderedAt: new Date().toISOString(),
    },
  };
}

export default function SSRPage({ healthData, error, renderedAt }) {
  return (
    <AppLayout>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: 26, color: 'var(--text)' }}>
          SSR (Server-Side Rendering)
        </h1>
        <p style={{ fontSize: 13, color: 'var(--text3)', marginTop: 5 }}>
          This page is rendered on the server using <code>getServerSideProps()</code> on every request.
        </p>
      </div>

      <div style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 14, padding: 24 }}>
        <div style={{ marginBottom: 16 }}>
          <span style={{ fontSize: 11, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
            Rendered at (server time)
          </span>
          <div style={{ fontSize: 14, color: 'var(--text)', marginTop: 4, fontFamily: 'monospace' }}>
            {renderedAt}
          </div>
        </div>

        <div style={{ height: 1, background: 'var(--border)', margin: '16px 0' }} />

        <div style={{ marginBottom: 12, fontSize: 13, fontWeight: 500, color: 'var(--text)' }}>
          API Health Check (fetched on the server)
        </div>

        {error ? (
          <div style={{ color: 'var(--coral)', fontSize: 13 }}>Error: {error}</div>
        ) : healthData ? (
          <pre style={{ background: 'var(--card2)', padding: 16, borderRadius: 8, fontSize: 12, color: 'var(--text2)', overflow: 'auto' }}>
            {JSON.stringify(healthData, null, 2)}
          </pre>
        ) : (
          <div style={{ color: 'var(--text3)', fontSize: 13 }}>No data</div>
        )}

        <div style={{ marginTop: 20, padding: 14, background: 'var(--card2)', borderRadius: 8, fontSize: 12, color: 'var(--text3)', lineHeight: 1.6 }}>
          <strong style={{ color: 'var(--text2)' }}>How this works:</strong><br />
          1. When you request this page, Next.js runs <code>getServerSideProps()</code> on the server.<br />
          2. The server fetches data from the backend API.<br />
          3. The fetched data is passed as <code>props</code> to the page component.<br />
          4. The server renders the full HTML and sends it to your browser.<br />
          5. Refresh the page — the timestamp updates because SSR runs on every request.
        </div>
      </div>
    </AppLayout>
  );
}
