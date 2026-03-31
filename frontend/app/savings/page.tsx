'use client';

import { useState, useEffect } from 'react';
import SectionLabel from '@/components/SectionLabel';
import Card from '@/components/Card';
import { useAuth } from '@/context/AuthContext';

interface SavingsData {
  current: number;
  target: number;
}

const milestones = [
  { label: 'Emergency Fund', amount: 5000, timeline: '~1 month buffer', color: 'var(--teal)' },
  { label: 'Land Deposit', amount: 20000, timeline: 'Q3 2026', color: 'var(--gold)' },
  { label: 'Flat', amount: 50000, timeline: 'Q4 2026', color: 'var(--coral)' },
  { label: 'Car Fund', amount: 80000, timeline: '2027+', color: 'var(--accent)' },
];

const rules = [
  'Income first — maximize earning before optimizing spending',
  'Land before flat — secure property, then build',
  'Flat before car — housing is the priority',
  'A Solution pays you — all income through the SHPK',
  'Kosovo tax is 9% — plan for it, don\'t be surprised',
];

export default function Savings() {
  const { authFetch } = useAuth();
  const [savings, setSavings] = useState<SavingsData>({ current: 0, target: 80000 });
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [editCurrent, setEditCurrent] = useState('0');
  const [editTarget, setEditTarget] = useState('80000');

  const fetchSavings = () => {
    authFetch('/api/savings')
      .then(r => r.json())
      .then(data => {
        setSavings(data);
        setEditCurrent(String(data.current));
        setEditTarget(String(data.target));
        setLoading(false);
      })
      .catch((err) => { console.error('Failed to load savings:', err); setLoading(false); });
  };

  useEffect(() => { fetchSavings(); }, [authFetch]);

  const handleSave = async () => {
    const current = parseFloat(editCurrent) || 0;
    const target = parseFloat(editTarget) || 80000;
    await authFetch('/api/savings', {
      method: 'POST',
      body: JSON.stringify({ current, target }),
    });
    setEditing(false);
    fetchSavings();
  };

  const percent = savings.target > 0 ? Math.min(100, (savings.current / savings.target) * 100) : 0;

  if (loading) {
    return (
      <div style={{ padding: '48px 32px 80px', maxWidth: 1200, margin: '0 auto' }}>
        <SectionLabel num="05" text="Savings Runway" />
        <p style={{ color: 'var(--muted)', textAlign: 'center', padding: 48 }}>Loading savings...</p>
      </div>
    );
  }

  return (
    <div style={{ padding: '48px 32px 80px', maxWidth: 1200, margin: '0 auto' }}>
      <SectionLabel num="05" text="Savings Runway" />

      <Card style={{ marginBottom: 32 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <span style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.12em', color: 'var(--muted)' }}>
            Progress to €{savings.target.toLocaleString()}
          </span>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <span style={{ fontSize: 11, color: 'var(--accent)' }}>{percent.toFixed(1)}%</span>
            <button onClick={() => setEditing(!editing)} style={editBtn}>
              {editing ? 'Cancel' : 'Edit'}
            </button>
          </div>
        </div>

        {editing && (
          <div style={{ display: 'flex', gap: 12, marginBottom: 16, alignItems: 'flex-end' }}>
            <div style={{ flex: 1 }}>
              <label style={{ display: 'block', fontSize: 11, color: 'var(--muted)', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Current (€)</label>
              <input
                type="number" value={editCurrent}
                onChange={e => setEditCurrent(e.target.value)}
                style={inputStyle}
              />
            </div>
            <div style={{ flex: 1 }}>
              <label style={{ display: 'block', fontSize: 11, color: 'var(--muted)', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Target (€)</label>
              <input
                type="number" value={editTarget}
                onChange={e => setEditTarget(e.target.value)}
                style={inputStyle}
              />
            </div>
            <button onClick={handleSave} style={saveBtn}>Save</button>
          </div>
        )}

        <div style={{ width: '100%', height: 8, background: 'var(--border)', borderRadius: 4, overflow: 'hidden' }}>
          <div style={{ height: '100%', width: `${percent}%`, background: 'var(--accent)', borderRadius: 4, transition: 'width 0.5s' }} />
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 12 }}>
          <span style={{ fontSize: 12, color: 'var(--accent)', fontWeight: 600 }}>€{savings.current.toLocaleString()}</span>
          <span style={{ fontSize: 12, color: 'var(--muted)' }}>€{savings.target.toLocaleString()}</span>
        </div>

        <div style={{ position: 'relative', height: 48, marginTop: 12 }}>
          {milestones.map(m => {
            const pos = savings.target > 0 ? Math.min(100, (m.amount / savings.target) * 100) : 0;
            const reached = savings.current >= m.amount;
            return (
              <div key={m.label} style={{ position: 'absolute', left: `${pos}%`, transform: 'translateX(-50%)', textAlign: 'center' }}>
                <div style={{ width: 2, height: 12, background: reached ? m.color : 'var(--border2)', margin: '0 auto 4px' }} />
                <div style={{ fontSize: 10, color: reached ? m.color : 'var(--muted2)', whiteSpace: 'nowrap' }}>€{(m.amount / 1000).toFixed(0)}k</div>
              </div>
            );
          })}
        </div>
      </Card>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 48 }}>
        {milestones.map(m => {
          const reached = savings.current >= m.amount;
          return (
            <Card key={m.label} style={{ textAlign: 'center', opacity: reached ? 1 : 0.7 }}>
              <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.12em', color: 'var(--muted)', marginBottom: 8 }}>
                {m.label}
              </div>
              <div style={{ fontFamily: 'Syne', fontWeight: 700, fontSize: 24, color: reached ? m.color : 'var(--muted2)', marginBottom: 4 }}>
                €{m.amount.toLocaleString()}
              </div>
              <div style={{ fontSize: 11, color: 'var(--muted2)' }}>{m.timeline}</div>
              {reached && <div style={{ fontSize: 10, color: m.color, marginTop: 8, fontWeight: 600 }}>✓ REACHED</div>}
            </Card>
          );
        })}
      </div>

      <SectionLabel num="05.1" text="Financial Rules" />

      <Card>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {rules.map((rule, i) => (
            <div
              key={i}
              style={{
                display: 'flex', alignItems: 'center', gap: 12,
                padding: '8px 0',
                borderBottom: i < rules.length - 1 ? '1px solid var(--border)' : 'none',
              }}
            >
              <span style={{ color: 'var(--accent)', fontWeight: 500, minWidth: 24, textAlign: 'center' }}>
                {String(i + 1).padStart(2, '0')}
              </span>
              <span>{rule}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  background: 'var(--bg)', border: '1px solid var(--border2)', borderRadius: 4,
  padding: '8px 12px', color: 'var(--text)', fontSize: 13, outline: 'none',
  width: '100%', fontFamily: 'inherit',
};

const editBtn: React.CSSProperties = {
  background: 'transparent', color: 'var(--muted)', border: '1px solid var(--border2)',
  borderRadius: 4, padding: '4px 12px', fontSize: 10, cursor: 'pointer',
  fontFamily: 'DM Mono, monospace', textTransform: 'uppercase', letterSpacing: '0.08em',
};

const saveBtn: React.CSSProperties = {
  background: 'var(--accent)', color: '#0a0a0a', border: 'none', borderRadius: 4,
  padding: '8px 20px', fontSize: 12, fontWeight: 600, cursor: 'pointer',
  fontFamily: 'DM Mono, monospace',
};
