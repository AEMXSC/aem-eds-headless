import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { scConfig } from '@/lib/sc';
import { siteUrl } from '@/lib/site';
import './globals.css';

const sc = scConfig();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: 'WKND Adventures',
  description: 'Guided adventures and field notes from the WKND team.',
  // SC Studio reads this to know which DA site the page's records come from
  other: { 'sc:site': `${sc.org}/${sc.site}` },
};

export default function RootLayout({ children }: { readonly children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        {/* SC Studio's bridge: does nothing unless the page is opened inside SC Studio */}
        <script src={sc.bridge} defer />
        {/* da.live's form preview: does nothing unless the page is opened inside da.live */}
        <script type="module" src="/da-preview.js" />
      </head>
      <body>
        <header className="masthead">
          <a className="brand" href="/">WKND</a>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
