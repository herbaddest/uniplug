import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { AuthProvider } from '@/context/auth-context';
import { WishlistProvider } from '@/context/wishlist-context';
import { NotificationProvider } from '@/context/notification-context';
import { CatalogProvider } from '@/context/catalog-context';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import MobileNav from '@/components/layout/MobileNav';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'UniPlug | Buy, Sell & Book Near You',
  description:
    'Kenya community marketplace for products and services. Discover textbooks, laptops, phones, clothes, furniture, and local services in your county.',
  icons: { icon: '/brand/uniplug-mark.png' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="w-full overflow-x-hidden">
      <body className={`${inter.className} w-full min-h-[100dvh] flex flex-col bg-[#FAF8F5] text-[#242B32] antialiased overflow-x-hidden`}>
        <AuthProvider>
          <WishlistProvider>
            <NotificationProvider>
              <CatalogProvider>
                <Navbar />
                <main className="flex-1 flex flex-col min-h-0 w-full overflow-x-hidden">{children}</main>
                <Footer />
                <MobileNav />
              </CatalogProvider>
            </NotificationProvider>
          </WishlistProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
