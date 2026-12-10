'use client';

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body
        style={{
          background: '#F5F2EA',
          color: '#111315',
          fontFamily: 'system-ui, -apple-system, sans-serif',
          margin: 0,
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: '100vh',
            padding: '1.5rem',
            textAlign: 'center',
          }}
        >
          <div
            style={{
              maxWidth: '460px',
              background: '#FFFFFF',
              border: '2px solid #111315',
              padding: '2rem',
            }}
          >
            <h1 style={{ fontSize: '1.5rem', fontWeight: 700, margin: '0 0 0.5rem' }}>
              Something went wrong
            </h1>
            <p style={{ fontSize: '0.9rem', color: '#5C584F', margin: '0 0 1.5rem' }}>
              PatentRadar encountered an unexpected error. Please retry.
            </p>
            <button
              type="button"
              onClick={reset}
              style={{
                padding: '0.65rem 1.25rem',
                background: '#E03E1A',
                border: 'none',
                color: '#FFFFFF',
                fontSize: '0.8rem',
                fontWeight: 600,
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                cursor: 'pointer',
              }}
            >
              Try Again
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
