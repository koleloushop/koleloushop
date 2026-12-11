import type { ReactNode } from 'react';
import { resolveLocale } from '@/lib/server';
import { makeT } from '@/lib/translate';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { BottomNav } from '@/components/BottomNav';
import { CartDrawer } from '@/components/CartDrawer';
import { CookieBanner } from '@/components/CookieBanner';
import { AdminBar } from '@/components/AdminBar';
import { InstallPrompt } from '@/components/InstallPrompt';

/** Coque de la boutique : en-tête, navigation du bas (mobile), panier latéral, pied de page. */
export default async function ShopLayout({ children, params }: { children: ReactNode; params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  const { boot } = await resolveLocale(lang);
  const t = makeT(boot.strings, lang);
  return (
    <div className="shell">
      <AdminBar />
      <Header boot={boot} />
      <main id="content">{children}</main>
      <Footer boot={boot} lang={lang} t={t} />
      <BottomNav />
      <CartDrawer />
      <CookieBanner />
      <InstallPrompt />
    </div>
  );
}
