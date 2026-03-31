'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';

const links = [
  { href: '/', label: 'Home' },
  { href: '/roadmap', label: 'Roadmap' },
  { href: '/income', label: 'Income' },
  { href: '/goals', label: 'Goals' },
  { href: '/rhythm', label: 'Rhythm' },
  { href: '/savings', label: 'Savings' },
  { href: '/actions', label: 'Actions' },
];

export default function Nav() {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  return (
    <nav
      style={{
        position: 'fixed',
        top: 0, left: 0, right: 0,
        height: 56,
        background: 'rgba(10,10,10,0.92)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        borderBottom: '1px solid var(--border)',
        display: 'flex',
        alignItems: 'center',
        padding: '0 32px',
        zIndex: 100,
      }}
    >
      <Link
        href="/"
        style={{
          fontFamily: 'Syne, sans-serif',
          fontWeight: 800,
          fontSize: 16,
          color: 'var(--accent)',
          marginRight: 40,
          letterSpacing: '-0.02em',
          textDecoration: 'none',
        }}
      >
        A SOLUTION
      </Link>
      <div style={{ display: 'flex', height: '100%', alignItems: 'stretch', flex: 1 }}>
        {links.map(link => {
          const isActive = pathname === link.href;
          return (
            <Link
              key={link.href}
              href={link.href}
              style={{
                fontFamily: 'DM Mono, monospace',
                fontSize: 11,
                fontWeight: 500,
                textTransform: 'uppercase',
                letterSpacing: '0.12em',
                color: isActive ? 'var(--accent)' : 'var(--muted)',
                textDecoration: 'none',
                padding: '0 16px',
                display: 'flex',
                alignItems: 'center',
                borderBottom: isActive ? '2px solid var(--accent)' : '2px solid transparent',
                transition: 'color 0.2s, border-color 0.2s',
              }}
            >
              {link.label}
            </Link>
          );
        })}
      </div>
      {user && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <span style={{
            fontFamily: 'DM Mono, monospace',
            fontSize: 11,
            color: 'var(--muted)',
          }}>
            {user.name}
          </span>
          <button
            onClick={logout}
            style={{
              fontFamily: 'DM Mono, monospace',
              fontSize: 11,
              fontWeight: 500,
              textTransform: 'uppercase',
              letterSpacing: '0.1em',
              color: 'var(--muted)',
              background: 'none',
              border: '1px solid var(--border2)',
              borderRadius: 4,
              padding: '6px 12px',
              cursor: 'pointer',
              transition: 'color 0.2s, border-color 0.2s',
            }}
          >
            Logout
          </button>
        </div>
      )}
    </nav>
  );
}
