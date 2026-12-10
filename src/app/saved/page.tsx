import type { Metadata } from 'next';
import { SavedClient } from '@/components/saved-client';

export const metadata: Metadata = {
  title: 'Saved Patents',
  description: 'Your locally bookmarked NASA patents shortlist with one-click CSV export.',
  alternates: { canonical: '/saved' },
};

export default function SavedPage() {
  return <SavedClient />;
}
