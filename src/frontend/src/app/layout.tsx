import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Nexus AI - Your Data, Answered.',
  description: 'Stop wrestling with spreadsheets and dashboards. Just ask Nexus questions in plain English and get instant insights from all your business data.',
  keywords: ['AI', 'business intelligence', 'data analytics', 'reporting', 'chatbot', 'automation'],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://api.fontshare.com" />
      </head>
      <body>{children}</body>
    </html>
  );
}
