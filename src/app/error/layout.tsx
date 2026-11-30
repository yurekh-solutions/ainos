import type { Metadata } from 'next';

// Auth failures are transactional: useful to the person who just hit one, useless
// and misleading in an index (it previously inherited the site's business-suite
// title). Client components cannot export metadata, so this tiny sibling layout
// carries it.
export const metadata: Metadata = {
  title: 'Sign-in error',
  robots: { index: false, follow: false },
};

export default function AuthErrorLayout({ children }: { children: React.ReactNode }) {
  return children;
}
