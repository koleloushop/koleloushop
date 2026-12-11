import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import '@fontsource-variable/plus-jakarta-sans';
import '@/styles/base.css';
import '@/styles/components.css';
import '@/styles/shop.css';
import '@/styles/account.css';
import '@/styles/admin.css';
import '@/styles/compact.css';
import { resolveLocale, readTheme } from '@/lib/server';
import { I18nProvider } from '@/lib/i18n';
import { ThemeProvider } from '@/lib/theme';
import { ToastProvider } from '@/lib/toast';
import { SessionProvider } from '@/lib/session';
import { CartProvider } from '@/lib/cart';
import { WishlistProvider } from '@/lib/wishlist';
import { ApiLocale } from '@/components/ApiLocale';
import { PwaProvider } from '@/lib/pwa';
import { Resilience } from '@/components/Resilience';
import { BootstrapProvider } from '@/components/BootstrapContext';
import { themeCss } from '@/lib/theme-css';
import { SITE_URL } from '@/lib/config';

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  try {
    const { boot } = await resolveLocale(lang);
    const name = boot.settings.store.name;
    return {
      metadataBase: new URL(SITE_URL),
      title: { default: name, template: `%s · ${name}` },
      description: boot.strings['seo.description'] || undefined,
      applicationName: name,
      manifest: '/manifest.webmanifest',
      icons: { icon: [{ url: '/brand/favicon-32.png', sizes: '32x32' }, { url: '/brand/icon.svg', type: 'image/svg+xml' }], apple: '/brand/apple-touch-icon.png' },
      openGraph: { siteName: name, images: ['/brand/share-1200x630.png'], type: 'website' },
      alternates: { languages: Object.fromEntries(boot.languages.filter((l) => l.isActive).map((l) => [l.code, `/${l.code}`])) },
    };
  } catch {
    return { title: 'KoLelouShop' };
  }
}

export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#ffffff' };

export default async function RootLayout({ children, params }: { children: ReactNode; params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  const { boot } = await resolveLocale(lang);
  const mode = await readTheme();
  return (
    <html lang={lang} data-theme={mode === 'dark' ? 'dark' : 'light'} suppressHydrationWarning>
      <head>
        <style dangerouslySetInnerHTML={{ __html: themeCss(boot.theme) }} />
        <meta name="theme-color" content="#ffffff" />
        {/* évite l'éclair blanc quand le thème « système » est sombre */}
        <script dangerouslySetInnerHTML={{ __html: `try{var m=document.cookie.match(/kls_theme=(\\w+)/);if(m&&m[1]==='system'&&matchMedia('(prefers-color-scheme: dark)').matches)document.documentElement.dataset.theme='dark'}catch(e){}` }} />
      </head>
      <body>
        <I18nProvider locale={lang} strings={boot.strings} languages={boot.languages.filter((l) => l.isActive)} currency={boot.settings.store.currency}>
          <ThemeProvider initial={mode}>
            <ToastProvider>
              <SessionProvider>
                <ApiLocale locale={lang} />
                <Resilience />
                <PwaProvider><BootstrapProvider boot={boot}><WishlistProvider><CartProvider>{children}</CartProvider></WishlistProvider></BootstrapProvider></PwaProvider>
              </SessionProvider>
            </ToastProvider>
          </ThemeProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
