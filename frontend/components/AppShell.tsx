'use client';

import Nav from './Nav';

export default function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Nav />
      <main style={{ paddingTop: 56, minHeight: '100vh' }}>
        {children}
      </main>
    </>
  );
}
