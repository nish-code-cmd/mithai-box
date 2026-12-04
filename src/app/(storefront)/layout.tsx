import { Suspense } from 'react';
import { AnnouncementBar } from '@/components/layout/AnnouncementBar';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { CartDrawer } from '@/components/cart/CartDrawer';
import { Toaster } from '@/components/ui/Toast';
import { ScrollEffects } from '@/components/ui/ScrollEffects';
import { MobileActionBar } from '@/components/layout/MobileActionBar';
import { SiteProvider } from '@/components/layout/SiteProvider';
import { AdminReturnPill } from '@/components/layout/AdminReturnPill';
import { getSiteProfile } from '@/lib/site-content';

export default async function StorefrontLayout({ children }: { children: React.ReactNode }) {
  const site = await getSiteProfile();
  return (
    <SiteProvider value={site}>
      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[200] focus:rounded focus:bg-[#681C2D] focus:px-4 focus:py-2 focus:text-sm focus:text-white">Skip to main content</a>
      <AnnouncementBar />
      <Header />
      <main id="main-content" tabIndex={-1} className="overflow-x-clip">
        <Suspense>{children}</Suspense>
      </main>
      <Footer />
      <CartDrawer />
      <Toaster />
      <ScrollEffects />
      <MobileActionBar />
      <AdminReturnPill />
    </SiteProvider>
  );
}
