import type { Metadata, Viewport } from 'next';
import { Space_Grotesk, Inter, IBM_Plex_Mono } from 'next/font/google';
import './globals.css';
import { Providers } from '@/components/providers';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';

const spaceGrotesk = Space_Grotesk({
  variable: '--font-space-grotesk',
  subsets: ['latin'],
  weight: ['500', '600', '700'],
});

const inter = Inter({
  variable: '--font-inter',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
});

const ibmPlexMono = IBM_Plex_Mono({
  variable: '--font-ibm-plex-mono',
  subsets: ['latin'],
  weight: ['400', '500', '600'],
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#F5F2EA',
};

export const metadata: Metadata = {
  metadataBase: new URL('https://patentradar.app'),
  title: {
    default: 'PatentRadar — NASA Open Patent Archive',
    template: '%s | PatentRadar',
  },
  description:
    'Browse, search, and license 600+ real NASA patents across 10 research centers, including free 3-year licenses through Startup NASA.',
  keywords: [
    'NASA patents',
    'Startup NASA',
    'technology transfer',
    'patent licensing',
    'NASA T2',
    'aerospace patents',
  ],
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: 'PatentRadar — NASA Open Patent Archive',
    description:
      'Browse, search, and license 600+ real NASA patents across 10 research centers.',
    type: 'website',
    siteName: 'PatentRadar',
    url: 'https://patentradar.app',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'PatentRadar — NASA Open Patent Archive',
    description:
      'Browse, search, and license 600+ real NASA patents across 10 research centers.',
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${spaceGrotesk.variable} ${inter.variable} ${ibmPlexMono.variable}`}>
      <head>
        <link rel="dns-prefetch" href="https://technology.nasa.gov" />
        <link rel="preconnect" href="https://technology.nasa.gov" crossOrigin="anonymous" />
      </head>
      <body className="min-h-screen flex flex-col overflow-x-clip bg-[var(--paper)] text-[var(--ink)] font-sans antialiased">
        <Providers>
          <SiteHeader />
          <main className="flex-1 min-w-0">{children}</main>
          <SiteFooter />
        </Providers>
      </body>
    </html>
  );
}
