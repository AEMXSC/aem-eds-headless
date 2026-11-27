import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: 'WKND Adventures',
  description: 'Guided adventures and field notes from the WKND team.',
};

export default function RootLayout({ children }: { readonly children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="masthead">
          <a className="brand" href="/">WKND</a>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
