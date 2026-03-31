'use client';

import { useState, useEffect } from 'react';
import SectionLabel from '@/components/SectionLabel';
import Card from '@/components/Card';
import { useAuth } from '@/context/AuthContext';

interface Goal {
  id: number;
  title: string;
  description: string;
  icon: string;
  tag: string;
  tagColor: string;
  target: string;
  progress: number;
  orderIndex: number;
}

const colorMap: Record<string, { bg: string; color: string }> = {
  accent: { bg: 'rgba(200,240,96,0.1)', color: 'var(--accent)' },
  blue: { bg: 'rgba(79,158,255,0.1)', color: 'var(--blue)' },
  gold: { bg: 'rgba(212,168,67,0.1)', color: 'var(--gold)' },
  coral: { bg: 'rgba(255,107,74,0.1)', color: 'var(--coral)' },
  teal: { bg: 'rgba(45,212,160,0.1)', color: 'var(--teal)' },
  pink: { bg: 'rgba(224,96,144,0.1)', color: 'var(--pink)' },
  amber: { bg: 'rgba(240,160,48,0.1)', color: 'var(--amber)' },
};

const defaultGoal: Omit<Goal, 'id'> = {
  title: '', description: '', icon: '🎯', tag: 'Priority',
  tagColor: 'accent', target: '', progress: 0, orderIndex: 0,
};

export default function Goals() {
  const { authFetch } = useAuth();
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState(defaultGoal);

  const fetchGoals = () => {
    authFetch('/api/goals')
      .then(r => r.json())
      .then(data => { setGoals(data); setLoading(false); })
      .catch((err) => { console.error('Failed to load goals:', err); setLoading(false); });
  };

  useEffect(() => { fetchGoals(); }, [authFetch]);

  const handleSave = async () => {
    if (!form.title.trim()) return;
    if (editingId) {
      await authFetch(`/api/goals/${editingId}`, {
        method: 'PUT',
        body: JSON.stringify(form),
      });
    } else {
      await authFetch('/api/goals', {
        method: 'POST',
        body: JSON.stringify({ ...form, orderIndex: goals.length }),
      });
    }
    setEditingId(null);
    setShowAdd(false);
    setForm(defaultGoal);
    fetchGoals();
  };

  const handleDelete = async (id: number) => {
    await authFetch(`/api/goals/${id}`, { method: 'DELETE' });
    fetchGoals();
  };

  const handleEdit = (goal: Goal) => {
    setForm({ title: goal.title, description: goal.description, icon: goal.icon, tag: goal.tag, tagColor: goal.tagColor, target: goal.target, progress: goal.progress, orderIndex: goal.orderIndex });
    setEditingId(goal.id);
    setShowAdd(true);
  };

  const handleProgressChange = async (goal: Goal, progress: number) => {
    await authFetch(`/api/goals/${goal.id}`, {
      method: 'PUT',
      body: JSON.stringify({ progress }),
    });
    fetchGoals();
  };

  const colorKeys = Object.keys(colorMap);

  if (loading) {
    return (
      <div style={{ padding: '48px 32px 80px', maxWidth: 1200, margin: '0 auto' }}>
        <SectionLabel num="03" text="Goal Tracker" />
        <p style={{ color: 'var(--muted)', textAlign: 'center', padding: 48 }}>Loading goals...</p>
      </div>
    );
  }

  return (
    <div style={{ padding: '48px 32px 80px', maxWidth: 1200, margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32 }}>
        <SectionLabel num="03" text="Goal Tracker" />
        <button
          onClick={() => { setShowAdd(true); setEditingId(null); setForm(defaultGoal); }}
          style={{
            background: 'var(--accent)', color: '#0a0a0a', border: 'none', borderRadius: 4,
            padding: '8px 16px', fontSize: 12, fontWeight: 600, cursor: 'pointer',
            fontFamily: 'DM Mono, monospace', textTransform: 'uppercase', letterSpacing: '0.08em',
          }}
        >
          + Add Goal
        </button>
      </div>

      {showAdd && (
        <Card style={{ marginBottom: 24, border: '1px solid var(--accent)' }}>
          <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 16, color: 'var(--accent)' }}>
            {editingId ? 'Edit Goal' : 'New Goal'}
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <input
              placeholder="Title"
              value={form.title}
              onChange={e => setForm({ ...form, title: e.target.value })}
              style={inputStyle}
            />
            <input
              placeholder="Icon (emoji)"
              value={form.icon}
              onChange={e => setForm({ ...form, icon: e.target.value })}
              style={inputStyle}
            />
            <input
              placeholder="Description"
              value={form.description}
              onChange={e => setForm({ ...form, description: e.target.value })}
              style={{ ...inputStyle, gridColumn: '1 / -1' }}
            />
            <input
              placeholder="Tag (e.g. Priority 1)"
              value={form.tag}
              onChange={e => setForm({ ...form, tag: e.target.value })}
              style={inputStyle}
            />
            <select
              value={form.tagColor}
              onChange={e => setForm({ ...form, tagColor: e.target.value })}
              style={inputStyle}
            >
              {colorKeys.map(k => <option key={k} value={k}>{k}</option>)}
            </select>
            <input
              placeholder="Target date (e.g. Q2 2026)"
              value={form.target}
              onChange={e => setForm({ ...form, target: e.target.value })}
              style={inputStyle}
            />
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <label style={{ color: 'var(--muted)', fontSize: 12 }}>Progress: {form.progress}%</label>
              <input
                type="range" min={0} max={100} step={5}
                value={form.progress}
                onChange={e => setForm({ ...form, progress: Number(e.target.value) })}
                style={{ flex: 1 }}
              />
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
            <button onClick={handleSave} style={btnPrimary}>
              {editingId ? 'Update' : 'Create'}
            </button>
            <button onClick={() => { setShowAdd(false); setEditingId(null); setForm(defaultGoal); }} style={btnSecondary}>
              Cancel
            </button>
          </div>
        </Card>
      )}

      {goals.length === 0 ? (
        <p style={{ color: 'var(--muted)', textAlign: 'center', padding: 48 }}>
          No goals yet. Click "+ Add Goal" to create one.
        </p>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
          {goals.map(g => {
            const c = colorMap[g.tagColor] || colorMap.accent;
            return (
              <Card key={g.id}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: 12 }}>
                  <span style={{ fontSize: 24 }}>{g.icon}</span>
                  <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                    <span
                      style={{
                        fontSize: 10, fontWeight: 500, textTransform: 'uppercase',
                        letterSpacing: '0.08em', padding: '3px 8px', borderRadius: 2,
                        fontFamily: 'DM Mono, monospace',
                        background: c.bg, color: c.color,
                      }}
                    >
                      {g.tag}
                    </span>
                    <button onClick={() => handleEdit(g)} style={iconBtn} title="Edit">✏️</button>
                    <button onClick={() => handleDelete(g.id)} style={iconBtn} title="Delete">🗑️</button>
                  </div>
                </div>
                <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 6 }}>{g.title}</h3>
                <p style={{ color: 'var(--muted)', fontSize: 12, marginBottom: 16 }}>{g.description}</p>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span style={{ fontSize: 11, color: 'var(--muted)' }}>Progress</span>
                  <span style={{ fontSize: 11, color: c.color }}>{g.progress}%</span>
                </div>
                <input
                  type="range" min={0} max={100} step={5}
                  value={g.progress}
                  onChange={e => handleProgressChange(g, Number(e.target.value))}
                  style={{ width: '100%', cursor: 'pointer' }}
                />
                <div style={{ marginTop: 12, fontSize: 11, color: 'var(--muted2)' }}>Target: {g.target}</div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  background: 'var(--bg)', border: '1px solid var(--border2)', borderRadius: 4,
  padding: '8px 12px', color: 'var(--text)', fontSize: 13, outline: 'none',
  fontFamily: 'inherit',
};

const btnPrimary: React.CSSProperties = {
  background: 'var(--accent)', color: '#0a0a0a', border: 'none', borderRadius: 4,
  padding: '8px 20px', fontSize: 12, fontWeight: 600, cursor: 'pointer',
  fontFamily: 'DM Mono, monospace',
};

const btnSecondary: React.CSSProperties = {
  background: 'transparent', color: 'var(--muted)', border: '1px solid var(--border2)',
  borderRadius: 4, padding: '8px 20px', fontSize: 12, cursor: 'pointer',
  fontFamily: 'DM Mono, monospace',
};

const iconBtn: React.CSSProperties = {
  background: 'none', border: 'none', cursor: 'pointer', fontSize: 12,
  padding: '2px 4px', opacity: 0.6,
};
