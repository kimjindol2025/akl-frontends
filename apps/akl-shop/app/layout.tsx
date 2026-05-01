import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'AKL Shop',
  description: 'AKL Shop Management',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
