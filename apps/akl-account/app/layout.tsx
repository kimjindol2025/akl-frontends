import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'AKL Account',
  description: 'AKL Account Management',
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
