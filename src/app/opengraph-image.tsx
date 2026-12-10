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
                width: '48px',
                height: '48px',
                background: '#E03E1A',
                color: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '20px',
                fontWeight: 700,
              }}
            >
              PR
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
