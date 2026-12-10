import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'PatentRadar — NASA Open Patent Archive',
    short_name: 'PatentRadar',
    description:
      'Search, filter, and license 600+ real NASA patents across 10 research centers.',
    start_url: '/',
    display: 'standalone',
    background_color: '#F5F2EA',
    theme_color: '#F5F2EA',
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
      },
      {
        src: '/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: '/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
      },
    ],
  };
}
