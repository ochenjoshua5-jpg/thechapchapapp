import { ScrollViewStyleReset } from 'expo-router/html';
import type { ReactNode } from 'react';

export default function Root({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
        <meta name="theme-color" content="#7957FF" />
        <meta name="description" content="ChapChap is a school community prototype for Naalya Schools. Demo content is synthetic." />
        <link rel="manifest" href="/manifest.json" />
        <link rel="apple-touch-icon" href="/icon-1024.png" />
        <ScrollViewStyleReset />
        <style>{'html, body, #root { height: 100%; margin: 0; background: #fff; }'}</style>
      </head>
      <body>{children}</body>
    </html>
  );
}
