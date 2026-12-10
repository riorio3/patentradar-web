import { ImageResponse } from 'next/og';

export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          background: '#E03E1A',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          border: '10px solid #111315',
          color: '#FFFFFF',
          fontSize: '64px',
          fontWeight: 700,
          fontFamily: 'monospace',
        }}
      >
        PR
      </div>
    ),
    { ...size }
  );
}
