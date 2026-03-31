'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import SectionLabel from '@/components/SectionLabel';
import Card from '@/components/Card';
import { useAuth } from '@/context/AuthContext';

interface Stats {
  totalGoals: number;
  avgProgress: number;
  completedChecks: number;
  totalChecks: number;
  savingsCurrent: number;
  savingsTarget: number;
  savingsPercent: number;
}

const sections = [
  { num: '01', title: 'Roadmap', href: '/roadmap', color: 'var(--accent)', desc: '3-phase timeline from foundation to expansion. Track milestones and phases.' },
  { num: '02', title: 'Income', href: '/income', color: 'var(--blue)', desc: 'Interactive calculator for dual-job income projections and savings timeline.' },
  { num: '03', title: 'Goals', href: '/goals', color: 'var(--gold)', desc: 'Priority-ranked goal tracker with progress bars and target dates.' },
  { num: '04', title: 'Rhythm', href: '/rhythm', color: 'var(--teal)', desc: 'Weekly schedule and non-negotiable habits. Structure breeds results.' },
  { num: '05', title: 'Savings', href: '/savings', color: 'var(--coral)', desc: 'Savings runway to your target. Emergency fund → land → flat → car.' },
  { num: '06', title: 'Actions', href: '/actions', color: 'var(--amber)', desc: 'Weekly and monthly checklists. Track what gets done.' },
];

export default function Home() {
  const { authFetch } = useAuth();
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    authFetch('/api/stats')
      .then(r => r.json())
      .then(setStats)
      .catch((err) => console.error('Failed to load stats:', err));
  }, [authFetch]);

  return (
    <div style={{ padding: '48px 32px 80px', maxWidth: 1200, margin: '0 auto' }}>
      <div style={{ padding: '80px 0 60px', textAlign: 'center' }}>
        <h1 style={{ fontSize: 72, lineHeight: 0.95, marginBottom: 24, fontWeight: 800, letterSpacing: '-0.03em' }}>
          BUILD /<br />
          <span style={{ color: 'var(--accent)' }}>THE</span> /<br />
          SYSTEM.
        </h1>
        <p style={{ color: 'var(--muted)', fontSize: 13, maxWidth: 480, margin: '0 auto' }}>
          Personal operating system — track income, goals, savings, and weekly rhythm all in one place.
        </p>
      </div>

      <div style={{ display: 'flex', justifyContent: 'center', gap: 48, marginBottom: 64, flexWrap: 'wrap' }}>
        {[
          { label: 'Goals', value: stats ? String(stats.totalGoals) : '—', color: 'var(--gold)' },
          { label: 'Avg Progress', value: stats ? `${stats.avgProgress}%` : '—', color: 'var(--accent)' },
          { label: 'Actions Done', value: stats ? `${stats.completedChecks}/${stats.totalChecks}` : '—', color: 'var(--blue)' },
          { label: 'Savings', value: stats ? `€${Math.round(stats.savingsCurrent).toLocaleString()}` : '—', suffix: stats ? ` / €${Math.round(stats.savingsTarget).toLocaleString()}` : '', color: 'var(--coral)' },
        ].map(stat => (
          <div key={stat.label} style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.12em', color: 'var(--muted)', marginBottom: 4 }}>
              {stat.label}
            </div>
            <div style={{ fontFamily: 'Syne, sans-serif', fontWeight: 700, fontSize: 24, color: stat.color }}>
              {stat.value}
              {stat.suffix && <span style={{ fontSize: 14, color: 'var(--muted)' }}>{stat.suffix}</span>}
            </div>
          </div>
        ))}
      </div>

      <SectionLabel num="00" text="Sections" />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
        {sections.map(s => (
          <Link key={s.href} href={s.href} style={{ textDecoration: 'none', color: 'inherit' }}>
            <Card>
              <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.12em', color: 'var(--muted2)', marginBottom: 12 }}>
                {s.num}
              </div>
              <h3 style={{ fontSize: 18, color: s.color, marginBottom: 8, fontWeight: 700 }}>{s.title}</h3>
              <p style={{ color: 'var(--muted)', fontSize: 12, marginBottom: 16 }}>{s.desc}</p>
              <span style={{ color: s.color, fontSize: 12 }}>Open →</span>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
