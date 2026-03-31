import './globals.css';
import type { Metadata } from 'next';
import GrainOverlay from '@/components/GrainOverlay';
import { AuthProvider } from '@/context/AuthContext';
import AppShell from '@/components/AppShell';

export const metadata: Metadata = {
  title: 'A Solution — Life Plan System',
  description: 'Personal operating system for Altin Berisha',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <GrainOverlay />
          <AppShell>{children}</AppShell>
        </AuthProvider>
      </body>
    </html>
  );
}
