import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import '@fontsource/andika/latin-400.css';
import '@fontsource/andika/latin-700.css';
import '@fontsource/sansita/latin-700.css';
import '@fontsource/sansita/latin-800.css';
import './globals.css';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Ndakumva', robots: { index: false, follow: false } };
export const viewport: Viewport = { width: 'device-width', initialScale: 1 };
export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
