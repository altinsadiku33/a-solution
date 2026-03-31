'use client';

import { useState, useEffect } from 'react';
import SectionLabel from '@/components/SectionLabel';
import Card from '@/components/Card';
import { useAuth } from '@/context/AuthContext';

interface Check {
  id: number;
  label: string;
  category: string;
  completed: boolean;
  orderIndex: number;
}

export default function Actions() {
  const { authFetch } = useAuth();
  const [checks, setChecks] = useState<Check[]>([]);
  const [loading, setLoading] = useState(true);
  const [newWeekLabel, setNewWeekLabel] = useState('');
  const [newMonthLabel, setNewMonthLabel] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editLabel, setEditLabel] = useState('');

  const fetchChecks = () => {
    authFetch('/api/checks')
      .then(r => r.json())
      .then(data => { setChecks(data); setLoading(false); })
      .catch((err) => { console.error('Failed to load checks:', err); setLoading(false); });
  };

  useEffect(() => { fetchChecks(); }, [authFetch]);

  const weekItems = checks.filter(c => c.category === 'week');
  const monthItems = checks.filter(c => c.category === 'month');

  const toggle = async (check: Check) => {
    await authFetch(`/api/checks/${check.id}`, {
      method: 'PUT',
      body: JSON.stringify({ completed: !check.completed }),
    });
    fetchChecks();
  };

  const addCheck = async (category: string, label: string) => {
    if (!label.trim()) return;
    const items = checks.filter(c => c.category === category);
    await authFetch('/api/checks', {
      method: 'POST',
      body: JSON.stringify({ label, category, orderIndex: items.length }),
    });
    if (category === 'week') setNewWeekLabel('');
    else setNewMonthLabel('');
    fetchChecks();
  };

  const deleteCheck = async (id: number) => {
    await authFetch(`/api/checks/${id}`, { method: 'DELETE' });
    fetchChecks();
  };

  const saveEdit = async (id: number) => {
    if (!editLabel.trim()) return;
    await authFetch(`/api/checks/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ label: editLabel }),
    });
    setEditingId(null);
    setEditLabel('');
    fetchChecks();
  };

  const weekDone = weekItems.filter(i => i.completed).length;
  const monthDone = monthItems.filter(i => i.completed).length;

  const CheckList = ({ items, category, newLabel, setNewLabel }: {
    items: Check[]; category: string; newLabel: string; setNewLabel: (v: string) => void;
  }) => (
    <Card>
      {items.map(item => (
        <div
          key={item.id}
          style={{
            display: 'flex', alignItems: 'center', gap: 12,
            padding: '10px 0', borderBottom: '1px solid var(--border)',
          }}
        >
          <div
            onClick={() => toggle(item)}
            style={{
              width: 16, height: 16, minWidth: 16,
              border: item.completed ? 'none' : '1px solid var(--border2)',
              borderRadius: 2, display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: item.completed ? 'var(--accent)' : 'transparent',
              transition: 'all 0.2s', cursor: 'pointer',
            }}
          >
            {item.completed && <span style={{ color: '#0a0a0a', fontSize: 10, fontWeight: 700 }}>✓</span>}
          </div>
          <div style={{ flex: 1 }}>
            {editingId === item.id ? (
              <input
                value={editLabel}
                onChange={e => setEditLabel(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') saveEdit(item.id); if (e.key === 'Escape') setEditingId(null); }}
                onBlur={() => saveEdit(item.id)}
                autoFocus
                style={editInputStyle}
              />
            ) : (
              <span
                onClick={() => toggle(item)}
                style={{
                  textDecoration: item.completed ? 'line-through' : 'none',
                  opacity: item.completed ? 0.4 : 1, cursor: 'pointer', userSelect: 'none',
                }}
              >
                {item.label}
              </span>
            )}
          </div>
          <button
            onClick={() => { setEditingId(item.id); setEditLabel(item.label); }}
            style={tinyBtn} title="Edit"
          >✏️</button>
          <button onClick={() => deleteCheck(item.id)} style={tinyBtn} title="Delete">🗑️</button>
        </div>
      ))}

      <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
        <input
          placeholder="Add new item..."
          value={newLabel}
          onChange={e => setNewLabel(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') addCheck(category, newLabel); }}
          style={addInputStyle}
        />
        <button onClick={() => addCheck(category, newLabel)} style={addBtn}>+</button>
      </div>
    </Card>
  );

  if (loading) {
    return (
      <div style={{ padding: '48px 32px 80px', maxWidth: 1200, margin: '0 auto' }}>
        <SectionLabel num="06" text="Next Actions" />
        <p style={{ color: 'var(--muted)', textAlign: 'center', padding: 48 }}>Loading actions...</p>
      </div>
    );
  }

  return (
    <div style={{ padding: '48px 32px 80px', maxWidth: 1200, margin: '0 auto' }}>
      <SectionLabel num="06" text="Next Actions" />

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
        <div>
          <Card style={{ marginBottom: 16, textAlign: 'center' }}>
            <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.12em', color: 'var(--muted)', marginBottom: 8 }}>
              This Week
            </div>
            <div style={{ fontFamily: 'Syne', fontWeight: 700, fontSize: 20, marginBottom: 8 }}>
              {weekDone} / {weekItems.length} done
            </div>
            <div style={{ width: '100%', height: 2, background: 'var(--border)', borderRadius: 1, overflow: 'hidden' }}>
              <div style={{ height: '100%', width: weekItems.length ? `${(weekDone / weekItems.length) * 100}%` : '0%', background: 'var(--accent)', borderRadius: 1, transition: 'width 0.3s' }} />
            </div>
          </Card>
          <CheckList items={weekItems} category="week" newLabel={newWeekLabel} setNewLabel={setNewWeekLabel} />
        </div>

        <div>
          <Card style={{ marginBottom: 16, textAlign: 'center' }}>
            <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.12em', color: 'var(--muted)', marginBottom: 8 }}>
              This Month
            </div>
            <div style={{ fontFamily: 'Syne', fontWeight: 700, fontSize: 20, marginBottom: 8 }}>
              {monthDone} / {monthItems.length} done
            </div>
            <div style={{ width: '100%', height: 2, background: 'var(--border)', borderRadius: 1, overflow: 'hidden' }}>
              <div style={{ height: '100%', width: monthItems.length ? `${(monthDone / monthItems.length) * 100}%` : '0%', background: 'var(--blue)', borderRadius: 1, transition: 'width 0.3s' }} />
            </div>
          </Card>
          <CheckList items={monthItems} category="month" newLabel={newMonthLabel} setNewLabel={setNewMonthLabel} />
        </div>
      </div>
    </div>
  );
}

const editInputStyle: React.CSSProperties = {
  background: 'var(--bg)', border: '1px solid var(--accent)', borderRadius: 2,
  padding: '4px 8px', color: 'var(--text)', fontSize: 13, outline: 'none',
  width: '100%', fontFamily: 'inherit',
};

const addInputStyle: React.CSSProperties = {
  background: 'var(--bg)', border: '1px solid var(--border2)', borderRadius: 4,
  padding: '8px 12px', color: 'var(--text)', fontSize: 13, outline: 'none',
  flex: 1, fontFamily: 'inherit',
};

const addBtn: React.CSSProperties = {
  background: 'var(--accent)', color: '#0a0a0a', border: 'none', borderRadius: 4,
  width: 36, fontSize: 16, fontWeight: 700, cursor: 'pointer',
};

const tinyBtn: React.CSSProperties = {
  background: 'none', border: 'none', cursor: 'pointer', fontSize: 11,
  padding: '2px', opacity: 0.5,
};
