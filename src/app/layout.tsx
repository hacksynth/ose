import type { Metadata, Viewport } from 'next';
import { GeistSans } from 'geist/font/sans';
import { GeistMono } from 'geist/font/mono';
import './globals.css';
import { Toaster } from '@/components/ui/toaster';
import { PWARegister } from '@/components/pwa-register';

export const metadata: Metadata = {
  title: { default: 'OSE 软考备考', template: '%s | OSE' },
  description: 'OSE - Open Software Exam，一个开源的软考（系统分析师）备考系统。',
  manifest: '/manifest.webmanifest',
  applicationName: 'OSE',
  appleWebApp: {
    capable: true,
    title: 'OSE',
    statusBarStyle: 'default',
  },
  icons: {
    icon: [{ url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' }],
    apple: [{ url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' }],
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#171717',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body className="font-sans">
        {children}
        <Toaster />
        <PWARegister />
      </body>
    </html>
  );
}
