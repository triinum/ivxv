import type { Metadata } from 'next';
import { IBM_Plex_Sans, Syne } from 'next/font/google';
import './globals.css';

const display = Syne({
  subsets: ['latin'],
  variable: '--font-display-face',
  weight: ['600', '700', '800'],
});

const body = IBM_Plex_Sans({
  subsets: ['latin'],
  variable: '--font-body-face',
  weight: ['400', '500', '600', '700'],
});

export const metadata: Metadata = {
  title: 'FLIPKAART — Eesti korteri flip deal-finder',
  description:
    'Map-first apartment flip analytics: MAO, profit, and deal score for Estonian listings.',
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="et" data-theme="dark" suppressHydrationWarning>
      <body className={`${display.variable} ${body.variable}`}>
        <style>{`
          :root {
            --font-display: var(--font-display-face), 'Avenir Next', sans-serif;
            --font-body: var(--font-body-face), 'Segoe UI', sans-serif;
          }
        `}</style>
        {children}
      </body>
    </html>
  );
}
