import { ImageResponse } from 'next/og';

export const alt = 'PatentRadar — NASA Open Patent Archive';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background: '#F5F2EA',
          color: '#111315',
          padding: '64px 72px',
          border: '16px solid #111315',
          fontFamily: 'sans-serif',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '3px solid #111315',
            paddingBottom: '24px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
            <div
              style={{
                width: '52px',
                height: '52px',
                background: '#E03E1A',
                borderRadius: '8px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <svg width="52" height="52" viewBox="0 0 32 32" fill="none">
                <path d="M16 16 L16 6.4 A9.6 9.6 0 0 1 24.7 11.94 Z" fill="rgba(255,255,255,0.26)" />
                <circle cx="16" cy="16" r="9.6" stroke="#FFFFFF" strokeWidth="2" />
                <path d="M16 3.4V7.8 M16 24.2V28.6 M3.4 16H7.8 M24.2 16H28.6" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="butt" />
                <line x1="16" y1="16" x2="24.7" y2="11.94" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
                <circle cx="18.4" cy="10.61" r="1.4" fill="#FFFFFF" />
                <circle cx="16" cy="16" r="3" fill="#FFFFFF" />
                <circle cx="16" cy="16" r="1.85" fill="#111315" />
              </svg>
            </div>
            <span style={{ fontSize: '28px', fontWeight: 700, letterSpacing: '0.06em' }}>
              PATENTRADAR
            </span>
          </div>
          <span style={{ fontSize: '20px', color: '#5C584F', fontFamily: 'monospace' }}>
            NASA T2 ARCHIVE · 615 PATENTS
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <span
            style={{
              fontSize: '20px',
              color: '#E03E1A',
              fontWeight: 700,
              letterSpacing: '0.1em',
              fontFamily: 'monospace',
            }}
          >
            PUBLIC PATENT LICENSE INDEX
          </span>
          <div
            style={{
              fontSize: '68px',
              fontWeight: 700,
              lineHeight: 1.04,
              letterSpacing: '-0.03em',
              maxWidth: '960px',
            }}
          >
            NASA&apos;s open patent archive, ready to license.
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderTop: '2px solid #D4CEC0',
            paddingTop: '22px',
            fontSize: '20px',
            fontFamily: 'monospace',
            color: '#5C584F',
          }}
        >
          <span>PATENTRADAR.APP</span>
          <span style={{ color: '#14532D', fontWeight: 700 }}>
            STARTUP NASA · FREE UP TO 3 YRS
          </span>
        </div>
      </div>
    ),
    { ...size }
  );
}
