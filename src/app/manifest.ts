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
        src: '/apple-icon',
        sizes: '180x180',
        type: 'image/png',
      },
    ],
  };
}
