import type { Metadata, Viewport } from 'next';
import { appName } from '../brand';
import '@fontsource-variable/inter';
import './globals.css';
import './mobile-stitch.css';

export const metadata: Metadata = {
  title: `${appName} · Chi tiêu chuyến đi`,
  description: 'Theo dõi chi tiêu, chia tiền và quyết toán chuyến đi cùng bạn bè.',
  manifest: '/manifest.webmanifest',
  icons: { icon: '/icons/icon-192.png?v=my-travel', apple: '/icons/apple-touch.png?v=my-travel' },
  appleWebApp: { capable: true, statusBarStyle: 'default', title: appName },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#224d92',
};

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="vi"><body>{children}</body></html>;
}
