'use client';

import { useState } from 'react';
import SectionLabel from '@/components/SectionLabel';
import Card from '@/components/Card';
import { useResource } from '@/hooks/useResource';
import { SectionDef, FieldDef } from '@/lib/sections';

const FIELD_TYPES: { value: FieldDef['type']; label: string }[] = [
  { value: 'text', label: 'Text' },
  { value: 'number', label: 'Number' },
  { value: 'currency', label: 'Currency (€)' },
  { value: 'percent', label: 'Percent' },
  { value: 'date', label: 'Date' },
  { value: 'boolean', label: 'Yes/No' },
  { value: 'select', label: 'Choice (dropdown)' },
  { value: 'relation', label: 'Link to another section' },
  { value: 'formula', label: 'Computed formula' },
];

const VIEW_TYPES: { value: SectionDef['viewType']; label: string }[] = [
  { value: 'list', label: 'List (cards)' },
  { value: 'grid_by_day', label: 'Grid, grouped by a field (e.g. weekly schedule)' },
  { value: 'timeline', label: 'Timeline, grouped by a field' },
  { value: 'calculator', label: 'Calculator (highlights computed fields)' },
];

const slugify = (s: string) =>
  s.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

const blankField = (): FieldDef => ({ key: '', label: '', type: 'text', config: {}, orderIndex: 0 });

interface DraftSection {
  id?: number;
  key: string;
  name: string;
  icon: string;
  route?: string | null;
  viewType: SectionDef['viewType'];
  groupByFieldKey: string;
  fields: FieldDef[];
}

export default function SettingsPage() {
  const { items: sections, loading, create, update, remove } = useResource<SectionDef>('/api/sections');
  const [editing, setEditing] = useState<DraftSection | null>(null);

  const startCreate = () => setEditing({ key: '', name: '', icon: '📌', viewType: 'list', groupByFieldKey: '', fields: [blankField()] });
  const startEdit = (s: SectionDef) => setEditing({
    id: s.id, key: s.key, name: s.name, icon: s.icon, route: s.route,
    viewType: s.viewType, groupByFieldKey: s.viewConfig.groupByFieldKey ?? '',
    fields: s.fields.map(f => ({ ...f })),
  });
  const cancel = () => setEditing(null);

  const save = async () => {
    if (!editing || !editing.name.trim()) return;
    const fields = editing.fields.filter(f => f.label.trim()).map((f, i) => ({
      ...f,
      key: f.key || slugify(f.label),
      orderIndex: i,
    }));
    const viewConfig = editing.groupByFieldKey ? { groupByFieldKey: editing.groupByFieldKey } : {};
    if (editing.id) {
      await update(editing.id, { name: editing.name, icon: editing.icon, viewType: editing.viewType, viewConfig, fields });
    } else {
      await create({ key: slugify(editing.name), name: editing.name, icon: editing.icon, viewType: editing.viewType, viewConfig, fields });
    }
    setEditing(null);
  };

  const toggleVisible = (s: SectionDef) => update(s.id, { visible: !s.visible });

  const move = async (s: SectionDef, dir: -1 | 1) => {
    const sorted = [...sections].sort((a, b) => a.orderIndex - b.orderIndex);
    const idx = sorted.findIndex(x => x.id === s.id);
    const swapWith = sorted[idx + dir];
    if (!swapWith) return;
    await update(s.id, { orderIndex: swapWith.orderIndex });
    await update(swapWith.id, { orderIndex: s.orderIndex });
  };

  const updateField = (i: number, patch: Partial<FieldDef>) => {
    if (!editing) return;
    const fields = editing.fields.map((f, idx) => (idx === i ? { ...f, ...patch } : f));
    setEditing({ ...editing, fields });
  };

  const removeField = (i: number) => {
    if (!editing) return;
    setEditing({ ...editing, fields: editing.fields.filter((_, idx) => idx !== i) });
  };

  if (loading) {
    return <div style={{ padding: '48px 32px 80px', maxWidth: 1200, margin: '0 auto' }}>
      <SectionLabel num="⚙" text="Settings" />
      <p style={{ color: 'var(--muted)', textAlign: 'center', padding: 48 }}>Loading...</p>
    </div>;
  }

  const sorted = [...sections].sort((a, b) => a.orderIndex - b.orderIndex);

  return (
    <div style={{ padding: '48px 32px 80px', maxWidth: 1200, margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32 }}>
        <SectionLabel num="⚙" text="Custom Sections" />
        <button onClick={startCreate} style={btnPrimary}>+ New Section</button>
      </div>

      {editing && (
        <Card style={{ marginBottom: 24, border: '1px solid var(--accent)' }}>
          <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 16, color: 'var(--accent)' }}>
            {editing.id ? 'Edit Section' : 'New Section'}
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: '48px 1fr', gap: 12, marginBottom: 16 }}>
            <input style={inputStyle} value={editing.icon} onChange={e => setEditing({ ...editing, icon: e.target.value })} placeholder="🎯" />
            <input style={inputStyle} value={editing.name} onChange={e => setEditing({ ...editing, name: e.target.value })} placeholder="Section name (e.g. Habits)" />
          </div>

          {editing.route ? (
            <p style={{ color: 'var(--muted)', fontSize: 12, marginBottom: 16 }}>
              This is a built-in page ({editing.route}) — you can rename it, change its icon,
              or hide/reorder it in nav, but its fields are fixed for now.
            </p>
          ) : (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: editing.viewType === 'list' || editing.viewType === 'calculator' ? '1fr' : '1fr 1fr', gap: 12, marginBottom: 16 }}>
                <select style={inputStyle} value={editing.viewType} onChange={e => setEditing({ ...editing, viewType: e.target.value as SectionDef['viewType'] })}>
                  {VIEW_TYPES.map(v => <option key={v.value} value={v.value}>{v.label}</option>)}
                </select>
                {(editing.viewType === 'grid_by_day' || editing.viewType === 'timeline') && (
                  <select style={inputStyle} value={editing.groupByFieldKey} onChange={e => setEditing({ ...editing, groupByFieldKey: e.target.value })}>
                    <option value="">Group by which field?</option>
                    {editing.fields.filter(f => f.type === 'select').map(f => (
                      <option key={f.key || f.label} value={f.key || slugify(f.label)}>{f.label}</option>
                    ))}
                  </select>
                )}
              </div>

              <h4 style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Fields</h4>
              {editing.fields.map((f, i) => (
            <div key={i} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 8, marginBottom: 8, alignItems: 'center' }}>
              <input style={inputStyle} value={f.label} onChange={e => updateField(i, { label: e.target.value })} placeholder="Field label (e.g. Streak)" />
              <select style={inputStyle} value={f.type} onChange={e => updateField(i, { type: e.target.value as FieldDef['type'] })}>
                {FIELD_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
              <button onClick={() => removeField(i)} style={iconBtn} title="Remove field">🗑️</button>
              {f.type === 'select' && (
                <input
                  style={{ ...inputStyle, gridColumn: '1 / -1' }}
                  placeholder="Options, comma-separated (e.g. Good, Bad)"
                  value={(f.config.options ?? []).map(o => o.label ?? o.value).join(', ')}
                  onChange={e => updateField(i, {
                    config: {
                      options: e.target.value.split(',').map(s => s.trim()).filter(Boolean)
                        .map(label => ({ value: slugify(label) || label, label })),
                    },
                  })}
                />
              )}
              {f.type === 'relation' && (
                <div style={{ gridColumn: '1 / -1', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <select
                    style={inputStyle}
                    value={f.config.targetSectionKey ?? ''}
                    onChange={e => updateField(i, { config: { ...f.config, targetSectionKey: e.target.value } })}
                  >
                    <option value="">Link to which section?</option>
                    {sections.filter(s => !s.route && s.key !== editing.key).map(s => (
                      <option key={s.key} value={s.key}>{s.name}</option>
                    ))}
                  </select>
                  <select
                    style={inputStyle}
                    value={f.config.cardinality ?? 'one'}
                    onChange={e => updateField(i, { config: { ...f.config, cardinality: e.target.value as 'one' | 'many' } })}
                  >
                    <option value="one">Link to one entry</option>
                    <option value="many">Link to multiple entries</option>
                  </select>
                </div>
              )}
              {f.type === 'formula' && (
                <div style={{ gridColumn: '1 / -1' }}>
                  <input
                    style={inputStyle}
                    placeholder="Expression using other field keys, e.g. (hours * rate * 52 / 12) - expenses"
                    value={f.config.expression ?? ''}
                    onChange={e => updateField(i, { config: { expression: e.target.value } })}
                  />
                  <p style={{ fontSize: 10, color: 'var(--muted2)', marginTop: 4 }}>
                    Field keys: {editing.fields.filter(other => other !== f && other.type !== 'formula' && other.label.trim())
                      .map(other => other.key || slugify(other.label)).join(', ') || '(name your other fields first)'}
                  </p>
                </div>
              )}
                </div>
              ))}
              <button onClick={() => setEditing({ ...editing, fields: [...editing.fields, blankField()] })} style={{ ...btnSecondary, marginBottom: 16, fontSize: 11 }}>
                + Add field
              </button>
            </>
          )}

          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={save} style={btnPrimary}>{editing.id ? 'Update' : 'Create'}</button>
            <button onClick={cancel} style={btnSecondary}>Cancel</button>
          </div>
        </Card>
      )}

      {sorted.length === 0 ? (
        <p style={{ color: 'var(--muted)', textAlign: 'center', padding: 48 }}>
          No custom sections yet. Click &quot;+ New Section&quot; to build your first tracker.
        </p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {sorted.map((s, i) => (
            <Card key={s.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 16, opacity: s.visible ? 1 : 0.5 }}>
              <span style={{ fontSize: 18 }}>{s.icon}</span>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 500 }}>{s.name}{s.route && <span style={{ color: 'var(--muted2)', fontSize: 10, marginLeft: 8 }}>BUILT-IN</span>}</div>
                <div style={{ fontSize: 11, color: 'var(--muted)' }}>
                  {s.route ?? `/s/${s.key} · ${s.fields.length} field${s.fields.length === 1 ? '' : 's'}`}
                </div>
              </div>
              <button onClick={() => move(s, -1)} disabled={i === 0} style={iconBtn} title="Move up">↑</button>
              <button onClick={() => move(s, 1)} disabled={i === sorted.length - 1} style={iconBtn} title="Move down">↓</button>
              <button onClick={() => toggleVisible(s)} style={iconBtn} title={s.visible ? 'Hide from nav' : 'Show in nav'}>{s.visible ? '👁️' : '🚫'}</button>
              <button onClick={() => startEdit(s)} style={iconBtn} title="Edit">✏️</button>
              {!s.route && <button onClick={() => remove(s.id)} style={iconBtn} title="Delete">🗑️</button>}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  background: 'var(--bg)', border: '1px solid var(--border2)', borderRadius: 4,
  padding: '8px 12px', color: 'var(--text)', fontSize: 13, outline: 'none',
  fontFamily: 'inherit', width: '100%',
};

const btnPrimary: React.CSSProperties = {
  background: 'var(--accent)', color: '#0a0a0a', border: 'none', borderRadius: 4,
  padding: '8px 16px', fontSize: 12, fontWeight: 600, cursor: 'pointer',
  fontFamily: 'DM Mono, monospace', textTransform: 'uppercase', letterSpacing: '0.08em',
};

const btnSecondary: React.CSSProperties = {
  background: 'transparent', color: 'var(--muted)', border: '1px solid var(--border2)',
  borderRadius: 4, padding: '8px 20px', fontSize: 12, cursor: 'pointer',
  fontFamily: 'DM Mono, monospace',
};

const iconBtn: React.CSSProperties = {
  background: 'none', border: 'none', cursor: 'pointer', fontSize: 14,
  padding: '4px 6px', opacity: 0.7,
};
