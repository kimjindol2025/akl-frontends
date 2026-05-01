import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'AKL Note',
  description: 'AKL Note - 메모/노트 서비스',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body
        style={{
          backgroundColor: '#0d1829',
          color: '#e2e8f0',
          fontFamily: 'system-ui, -apple-system, sans-serif',
          minHeight: '100vh',
          margin: 0,
          overscrollBehavior: 'none',
        }}
      >
        {children}
      </body>
    </html>
  );
}
