import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { AuthProvider } from '@/context/auth-context';
import { WishlistProvider } from '@/context/wishlist-context';
import { NotificationProvider } from '@/context/notification-context';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import MobileNav from '@/components/layout/MobileNav';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'UniPlug | Buy, Sell & Book Near You',
  description:
    'Kenya community marketplace for products and services. Discover textbooks, laptops, phones, clothes, furniture, and local services in your county.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  interactiveWidget: 'resizes-content',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={`${inter.className} min-h-screen min-h-[100dvh] flex flex-col bg-[#FAF8F5] text-[#242B32] antialiased`}>
        <AuthProvider>
          <WishlistProvider>
            <NotificationProvider>
              <Navbar />
              <main className="flex-1 flex flex-col min-h-0">{children}</main>
              <Footer />
              <MobileNav />
            </NotificationProvider>
          </WishlistProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
