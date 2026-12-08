import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { AuthProvider } from '@/context/auth-context';
import { WishlistProvider } from '@/context/wishlist-context';
import { NotificationProvider } from '@/context/notification-context';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import MobileNav from '@/components/layout/MobileNav';
import { createClient } from '@/lib/supabase/server';
import { fetchProfile } from '@/lib/auth/profile';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'UniPlug | Buy, Sell & Book Near You',
  description:
    'Kenya community marketplace for products and services. Discover textbooks, laptops, phones, clothes, furniture, and local services in your county.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

// Auth state is read from request cookies, so every page is rendered per request.
export const dynamic = 'force-dynamic';

async function getInitialAuth() {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { user: null, profile: null };
    return { user, profile: await fetchProfile(supabase, user) };
  } catch {
    return { user: null, profile: null };
  }
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, profile } = await getInitialAuth();

  return (
    <html lang="en" className="w-full overflow-x-hidden">
      <body className={`${inter.className} w-full min-h-[100dvh] flex flex-col bg-[#FAF8F5] text-[#242B32] antialiased overflow-x-hidden`}>
        <AuthProvider initialUser={user} initialProfile={profile}>
          <WishlistProvider>
            <NotificationProvider>
              <Navbar />
              <main className="flex-1 flex flex-col min-h-0 w-full overflow-x-hidden">{children}</main>
              <Footer />
              <MobileNav />
            </NotificationProvider>
          </WishlistProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
