'use client';

import { useState, useEffect } from 'react';
import SectionLabel from '@/components/SectionLabel';
import Card from '@/components/Card';
import { useAuth } from '@/context/AuthContext';

interface ScheduleBlock {
  id: number;
  day: string;
  label: string;
  colorKey: string;
  orderIndex: number;
}

interface Principle {
  id: number;
  icon: string;
  title: string;
  description: string;
  orderIndex: number;
}

const colorKeyMap: Record<string, { bg: string; color: string }> = {
  accent: { bg: 'rgba(200,240,96,0.1)', color: 'var(--accent)' },
  blue: { bg: 'rgba(79,158,255,0.1)', color: 'var(--blue)' },
  teal: { bg: 'rgba(45,212,160,0.1)', color: 'var(--teal)' },
  amber: { bg: 'rgba(240,160,48,0.1)', color: 'var(--amber)' },
  pink: { bg: 'rgba(224,96,144,0.1)', color: 'var(--pink)' },
  coral: { bg: 'rgba(255,107,74,0.1)', color: 'var(--coral)' },
  gold: { bg: 'rgba(212,168,67,0.1)', color: 'var(--gold)' },
  muted: { bg: 'rgba(255,255,255,0.03)', color: 'var(--muted)' },
};

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function Rhythm() {
  const { authFetch } = useAuth();
  const [blocks, setBlocks] = useState<ScheduleBlock[]>([]);
  const [principles, setPrinciples] = useState<Principle[]>([]);
  const [loading, setLoading] = useState(true);

  const [addingDay, setAddingDay] = useState<string | null>(null);
  const [blockForm, setBlockForm] = useState({ label: '', colorKey: 'accent' });

  const [editingBlockId, setEditingBlockId] = useState<number | null>(null);
  const [editBlockForm, setEditBlockForm] = useState({ label: '', colorKey: 'accent' });

  const [addingPrinciple, setAddingPrinciple] = useState(false);
  const [principleForm, setPrincipleForm] = useState({ icon: '📌', title: '', description: '' });

  const [editingPrincipleId, setEditingPrincipleId] = useState<number | null>(null);
  const [editPrincipleForm, setEditPrincipleForm] = useState({ icon: '', title: '', description: '' });

  const fetchData = () => {
    Promise.all([
      authFetch('/api/schedule').then(r => r.json()),
      authFetch('/api/principles').then(r => r.json()),
    ])
      .then(([b, p]) => { setBlocks(b); setPrinciples(p); setLoading(false); })
      .catch((err) => { console.error('Failed to load schedule:', err); setLoading(false); });
  };

  useEffect(() => { fetchData(); }, [authFetch]);

  const addBlock = async (day: string) => {
    if (!blockForm.label.trim()) return;
    const dayBlocks = blocks.filter(b => b.day === day);
    await authFetch('/api/schedule', {
      method: 'POST',
      body: JSON.stringify({ day, label: blockForm.label, colorKey: blockForm.colorKey, orderIndex: dayBlocks.length }),
    });
    setAddingDay(null);
    setBlockForm({ label: '', colorKey: 'accent' });
    fetchData();
  };

  const deleteBlock = async (id: number) => {
    await authFetch(`/api/schedule/${id}`, { method: 'DELETE' });
    fetchData();
  };

  const saveEditBlock = async (id: number) => {
    await authFetch(`/api/schedule/${id}`, {
      method: 'PUT',
      body: JSON.stringify(editBlockForm),
    });
    setEditingBlockId(null);
    fetchData();
  };

  const addPrincipleHandler = async () => {
    if (!principleForm.title.trim()) return;
    await authFetch('/api/principles', {
      method: 'POST',
      body: JSON.stringify({ ...principleForm, orderIndex: principles.length }),
    });
    setAddingPrinciple(false);
    setPrincipleForm({ icon: '📌', title: '', description: '' });
    fetchData();
  };

  const deletePrinciple = async (id: number) => {
    await authFetch(`/api/principles/${id}`, { method: 'DELETE' });
    fetchData();
  };

  const saveEditPrinciple = async (id: number) => {
    await authFetch(`/api/principles/${id}`, {
      method: 'PUT',
      body: JSON.stringify(editPrincipleForm),
    });
    setEditingPrincipleId(null);
    fetchData();
  };

  if (loading) {
    return (
      <div style={{ padding: '48px 32px 80px', maxWidth: 1200, margin: '0 auto' }}>
        <SectionLabel num="04" text="Weekly Schedule" />
        <p style={{ color: 'var(--muted)', textAlign: 'center', padding: 48 }}>Loading schedule...</p>
      </div>
    );
  }

  const colorKeys = Object.keys(colorKeyMap);

  return (
    <div style={{ padding: '48px 32px 80px', maxWidth: 1200, margin: '0 auto' }}>
      <SectionLabel num="04" text="Weekly Schedule" />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 8 }}>
        {DAYS.map(day => {
          const dayBlocks = blocks.filter(b => b.day === day);
          return (
            <div key={day} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <div style={{
                fontSize: 11, fontWeight: 500, textTransform: 'uppercase',
                letterSpacing: '0.12em', color: 'var(--muted)', padding: '8px 0',
                textAlign: 'center', borderBottom: '1px solid var(--border)', marginBottom: 4,
              }}>
                {day}
              </div>
              {dayBlocks.map(block => {
                const ck = colorKeyMap[block.colorKey] || colorKeyMap.accent;
                if (editingBlockId === block.id) {
                  return (
                    <div key={block.id} style={{ padding: 4, background: 'var(--surface)', border: '1px solid var(--accent)', borderRadius: 4 }}>
                      <input
                        value={editBlockForm.label}
                        onChange={e => setEditBlockForm({ ...editBlockForm, label: e.target.value })}
                        onKeyDown={e => { if (e.key === 'Enter') saveEditBlock(block.id); }}
                        style={{ ...miniInputStyle, width: '100%', marginBottom: 4 }}
                        autoFocus
                      />
                      <select
                        value={editBlockForm.colorKey}
                        onChange={e => setEditBlockForm({ ...editBlockForm, colorKey: e.target.value })}
                        style={{ ...miniInputStyle, width: '100%', marginBottom: 4 }}
                      >
                        {colorKeys.map(k => <option key={k} value={k}>{k}</option>)}
                      </select>
                      <div style={{ display: 'flex', gap: 2 }}>
                        <button onClick={() => saveEditBlock(block.id)} style={{ ...miniBtn, background: 'var(--accent)', color: '#0a0a0a' }}>✓</button>
                        <button onClick={() => setEditingBlockId(null)} style={miniBtn}>✕</button>
                      </div>
                    </div>
                  );
                }
                return (
                  <div
                    key={block.id}
                    style={{
                      padding: '6px 8px', borderRadius: 4, fontSize: 11,
                      fontWeight: 500, textAlign: 'center',
                      background: ck.bg, color: ck.color,
                      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4,
                      position: 'relative', cursor: 'pointer',
                    }}
                    onClick={() => { setEditingBlockId(block.id); setEditBlockForm({ label: block.label, colorKey: block.colorKey }); }}
                  >
                    <span style={{ flex: 1 }}>{block.label}</span>
                    <button
                      onClick={e => { e.stopPropagation(); deleteBlock(block.id); }}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 9, opacity: 0.5, color: ck.color, padding: 0 }}
                    >✕</button>
                  </div>
                );
              })}
              {addingDay === day ? (
                <div style={{ padding: 4, background: 'var(--surface)', border: '1px solid var(--accent)', borderRadius: 4 }}>
                  <input
                    placeholder="Label"
                    value={blockForm.label}
                    onChange={e => setBlockForm({ ...blockForm, label: e.target.value })}
                    onKeyDown={e => { if (e.key === 'Enter') addBlock(day); }}
                    style={{ ...miniInputStyle, width: '100%', marginBottom: 4 }}
                    autoFocus
                  />
                  <select
                    value={blockForm.colorKey}
                    onChange={e => setBlockForm({ ...blockForm, colorKey: e.target.value })}
                    style={{ ...miniInputStyle, width: '100%', marginBottom: 4 }}
                  >
                    {colorKeys.map(k => <option key={k} value={k}>{k}</option>)}
                  </select>
                  <div style={{ display: 'flex', gap: 2 }}>
                    <button onClick={() => addBlock(day)} style={{ ...miniBtn, background: 'var(--accent)', color: '#0a0a0a' }}>+</button>
                    <button onClick={() => setAddingDay(null)} style={miniBtn}>✕</button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => { setAddingDay(day); setBlockForm({ label: '', colorKey: 'accent' }); }}
                  style={{
                    background: 'transparent', border: '1px dashed var(--border2)', borderRadius: 4,
                    padding: '6px', fontSize: 11, color: 'var(--muted2)', cursor: 'pointer',
                    textAlign: 'center',
                  }}
                >
                  +
                </button>
              )}
            </div>
          );
        })}
      </div>

      <p style={{ color: 'var(--muted)', marginTop: 32, padding: 16, borderLeft: '2px solid var(--border2)', fontSize: 12 }}>
        This rhythm adapts when the second job is landed — job app blocks convert to second job work blocks.
      </p>

      <div style={{ marginTop: 48 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32 }}>
          <SectionLabel num="04.1" text="Non-Negotiables" />
          <button onClick={() => setAddingPrinciple(true)} style={btnPrimary}>+ Add Principle</button>
        </div>
      </div>

      {addingPrinciple && (
        <Card style={{ marginBottom: 16, border: '1px solid var(--accent)' }}>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <input value={principleForm.icon} onChange={e => setPrincipleForm({ ...principleForm, icon: e.target.value })} style={{ ...inputStyle, width: 48, textAlign: 'center' }} />
            <input placeholder="Title" value={principleForm.title} onChange={e => setPrincipleForm({ ...principleForm, title: e.target.value })} style={{ ...inputStyle, flex: 1 }} />
            <input placeholder="Description" value={principleForm.description} onChange={e => setPrincipleForm({ ...principleForm, description: e.target.value })} style={{ ...inputStyle, flex: 2 }} />
            <button onClick={addPrincipleHandler} style={btnPrimary}>Add</button>
            <button onClick={() => setAddingPrinciple(false)} style={btnSecondary}>Cancel</button>
          </div>
        </Card>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 12 }}>
        {principles.map(p => (
          <Card key={p.id} style={{ padding: 16, position: 'relative' }}>
            {editingPrincipleId === p.id ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <input value={editPrincipleForm.icon} onChange={e => setEditPrincipleForm({ ...editPrincipleForm, icon: e.target.value })} style={{ ...inputStyle, width: 48 }} />
                <input value={editPrincipleForm.title} onChange={e => setEditPrincipleForm({ ...editPrincipleForm, title: e.target.value })} style={inputStyle} />
                <input value={editPrincipleForm.description} onChange={e => setEditPrincipleForm({ ...editPrincipleForm, description: e.target.value })} style={inputStyle} />
                <div style={{ display: 'flex', gap: 4 }}>
                  <button onClick={() => saveEditPrinciple(p.id)} style={btnPrimary}>Save</button>
                  <button onClick={() => setEditingPrincipleId(null)} style={btnSecondary}>Cancel</button>
                </div>
              </div>
            ) : (
              <>
                <div style={{ position: 'absolute', top: 8, right: 8, display: 'flex', gap: 2 }}>
                  <button onClick={() => { setEditingPrincipleId(p.id); setEditPrincipleForm({ icon: p.icon, title: p.title, description: p.description }); }} style={tinyBtn}>✏️</button>
                  <button onClick={() => deletePrinciple(p.id)} style={tinyBtn}>🗑️</button>
                </div>
                <div style={{ fontSize: 16, marginBottom: 8 }}>{p.icon}</div>
                <div style={{ fontWeight: 500, marginBottom: 4, fontSize: 12 }}>{p.title}</div>
                <div style={{ color: 'var(--muted)', fontSize: 11 }}>{p.description}</div>
              </>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  background: 'var(--bg)', border: '1px solid var(--border2)', borderRadius: 4,
  padding: '8px 12px', color: 'var(--text)', fontSize: 13, outline: 'none',
  fontFamily: 'inherit',
};

const miniInputStyle: React.CSSProperties = {
  background: 'var(--bg)', border: '1px solid var(--border2)', borderRadius: 2,
  padding: '4px 6px', color: 'var(--text)', fontSize: 10, outline: 'none',
  fontFamily: 'inherit',
};

const miniBtn: React.CSSProperties = {
  background: 'var(--surface)', border: '1px solid var(--border2)', borderRadius: 2,
  padding: '2px 8px', fontSize: 10, cursor: 'pointer', color: 'var(--muted)',
  fontFamily: 'DM Mono, monospace',
};

const btnPrimary: React.CSSProperties = {
  background: 'var(--accent)', color: '#0a0a0a', border: 'none', borderRadius: 4,
  padding: '8px 16px', fontSize: 12, fontWeight: 600, cursor: 'pointer',
  fontFamily: 'DM Mono, monospace', textTransform: 'uppercase', letterSpacing: '0.08em',
};

const btnSecondary: React.CSSProperties = {
  background: 'transparent', color: 'var(--muted)', border: '1px solid var(--border2)',
  borderRadius: 4, padding: '8px 16px', fontSize: 12, cursor: 'pointer',
  fontFamily: 'DM Mono, monospace',
};

const tinyBtn: React.CSSProperties = {
  background: 'none', border: 'none', cursor: 'pointer', fontSize: 11,
  padding: '2px', opacity: 0.5,
};
