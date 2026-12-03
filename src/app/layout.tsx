import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '@/context/auth-context';
import { WishlistProvider } from '@/context/wishlist-context';
import { NotificationProvider } from '@/context/notification-context';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import MobileNav from '@/components/layout/MobileNav';

export const metadata: Metadata = {
  title: 'UniPlug | The Campus Plug Marketplace',
  description:
    'The premier peer-to-peer campus marketplace. Discover textbooks, laptops, phones, hostel room essentials, furniture, and verified local sellers.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col bg-[#FAF8F5] text-[#242B32] antialiased">
        <AuthProvider>
          <WishlistProvider>
            <NotificationProvider>
              <Navbar />
              <main className="flex-1 pb-20 sm:pb-8">{children}</main>
              <Footer />
              <MobileNav />
            </NotificationProvider>
          </WishlistProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
