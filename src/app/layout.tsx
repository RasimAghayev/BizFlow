import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: {
    default: 'BizFlow — Business Management Made Simple',
    template: '%s | BizFlow',
  },
  description: 'Manage revenue, expenses, appointments, and get AI-powered insights for your small business.',
  keywords: ['business management', 'revenue tracking', 'expense management', 'appointments', 'AI', 'small business'],
  authors: [{ name: 'BizFlow' }],
  creator: 'BizFlow',
  publisher: 'BizFlow',
  formatDetection: {
    telephone: false,
  },
  metadataBase: new URL('https://bizflow.io'),
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://bizflow.io',
    siteName: 'BizFlow',
    title: 'BizFlow — Business Management Made Simple',
    description: 'Manage revenue, expenses, appointments, and get AI-powered insights for your small business.',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'BizFlow Dashboard',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'BizFlow — Business Management Made Simple',
    description: 'Manage revenue, expenses, appointments, and get AI-powered insights for your small business.',
    images: ['/og-image.png'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className="bg-background text-foreground">{children}</body>
    </html>
  );
}