import type { Metadata } from 'next';
import FoilShell from '@/components/foil/FoilShell';
import { SITE_URL } from '@/lib/foil/seo';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'FoilMatcher | Hydrofoil Sizing & Spec-Only Matcher',
    template: '%s | FoilMatcher',
  },
  description:
    'Find the right hydrofoil front wing size, aspect ratio, rear stabilizer, mast length, and ecosystem across wing, kite, wake, prone surf, downwind, pump, and parawing foiling.',
  openGraph: {
    type: 'website',
    siteName: 'FoilMatcher',
    url: SITE_URL,
    title: 'FoilMatcher | Hydrofoil Sizing & Spec-Only Matcher',
    description:
      'Pure physics-based hydrofoil sizing and unbiased spec comparison across 7 foiling disciplines.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'FoilMatcher | Hydrofoil Sizing & Spec-Only Matcher',
    description:
      'Pure physics-based hydrofoil sizing and unbiased spec comparison across 7 foiling disciplines.',
  },
};

export default function FoilSiteLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <FoilShell>{children}</FoilShell>;
}
