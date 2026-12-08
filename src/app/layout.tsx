import type { Metadata, Viewport } from 'next';
import './globals.css';
import { Providers } from '@/components/Providers';
import { Navbar } from '@/components/Navbar';


export const metadata: Metadata = {
  title: { default: 'Expense Tracker', template: '%s · Expense Tracker' },
  description: 'Track, filter and analyze your personal spending.',
};

export const viewport: Viewport = {
  themeColor: '#2370cd',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>
          <Navbar />
          <main className="mx-auto w-full max-w-6xl px-4 pb-24 pt-6 sm:px-6 sm:pt-8 lg:px-8">{children}</main>
        </Providers>
      </body>
    </html>
  );
}
