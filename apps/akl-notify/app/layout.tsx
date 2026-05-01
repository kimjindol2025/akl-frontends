import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'AKL Notify',
  description: 'AKL Notification Management',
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
