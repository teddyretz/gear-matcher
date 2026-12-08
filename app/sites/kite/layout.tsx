import type { Metadata } from 'next';
import KiteShell from '@/components/kite/KiteShell';
import { SITE_URL } from '@/lib/kite/seo';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'FindMyKite | Kite Specs, Sizing & Independent Reviews',
    template: '%s | FindMyKite',
  },
  description:
    'Match kites by discipline, bar system, wind range, and rider weight, with review sources labeled by commercial tie and zero sponsored rankings.',
  openGraph: {
    type: 'website',
    siteName: 'FindMyKite',
    url: SITE_URL,
  },
  twitter: { card: 'summary_large_image' },
  ...(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
    ? {
        verification: {
          google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
        },
      }
    : {}),
};

export default function KiteSiteLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <KiteShell>{children}</KiteShell>;
}
