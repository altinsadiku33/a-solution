'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import SectionLabel from '@/components/SectionLabel';
import Card from '@/components/Card';
import { useAuth } from '@/context/AuthContext';
import { useResource } from '@/hooks/useResource';
import { FieldInput, formatFieldValue, RelationOption } from '@/components/FieldInput';
import { SectionDef, Entry } from '@/lib/sections';

export default function CustomSectionPage() {
  const { key } = useParams<{ key: string }>();
  const { authFetch } = useAuth();
  const [allSections, setAllSections] = useState<SectionDef[] | null>(null);
  const [sectionLoading, setSectionLoading] = useState(true);
  const [relationOptions, setRelationOptions] = useState<Record<string, RelationOption[]>>({});

  useEffect(() => {
    authFetch('/api/sections')
      .then(r => r.json())
      .then(setAllSections)
      .catch(err => console.error('Failed to load section:', err))
      .finally(() => setSectionLoading(false));
  }, [authFetch, key]);

  const section = allSections?.find(s => s.key === key) ?? null;
  const relationFields = section?.fields.filter(f => f.type === 'relation') ?? [];

  useEffect(() => {
    if (!allSections || relationFields.length === 0) return;
    let cancelled = false;
    (async () => {
      const next: Record<string, RelationOption[]> = {};
      for (const field of relationFields) {
        const targetKey = field.config.targetSectionKey;
        const targetSection = allSections.find(s => s.key === targetKey);
        if (!targetSection) continue;
        const displayField = targetSection.fields.find(f => f.type !== 'relation' && f.type !== 'formula');
        const res = await authFetch(`/api/sections/${targetKey}/entries`);
        const targetEntries: Entry[] = await res.json();
        next[field.key] = targetEntries.map(e => ({
          value: e.id,
          label: displayField ? formatFieldValue(displayField, e.values[displayField.key]) : `#${e.id}`,
        }));
      }
      if (!cancelled) setRelationOptions(next);
    })();
    return () => { cancelled = true; };
    // relationFields is derived from `section` every render; comparing by key list avoids an infinite loop
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allSections, section?.key, JSON.stringify(relationFields.map(f => f.key))]);

  const endpoint = section ? `/api/sections/${section.key}/entries` : null;
  const { items: entries, loading: entriesLoading, create, update, remove } = useResource<Entry>(endpoint);

  const [showAdd, setShowAdd] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<Record<string, unknown>>({});

  if (sectionLoading || (section && entriesLoading)) {
    return <div style={{ padding: '48px 32px 80px', maxWidth: 1200, margin: '0 auto' }}>
      <p style={{ color: 'var(--muted)', textAlign: 'center', padding: 48 }}>Loading...</p>
    </div>;
  }

  if (!section) {
    return <div style={{ padding: '48px 32px 80px', maxWidth: 1200, margin: '0 auto' }}>
      <p style={{ color: 'var(--muted)', textAlign: 'center', padding: 48 }}>Section not found.</p>
    </div>;
  }

  const startAdd = (preset: Record<string, unknown> = {}) => { setForm(preset); setEditingId(null); setShowAdd(true); };
  const startEdit = (entry: Entry) => { setForm(entry.values); setEditingId(entry.id); setShowAdd(true); };
  const cancel = () => { setShowAdd(false); setEditingId(null); setForm({}); };

  const save = async () => {
    if (editingId) {
      await update(editingId, { values: form });
    } else {
      await create({ values: form, orderIndex: entries.length });
    }
    cancel();
  };

  const groupField = section.fields.find(f => f.key === section.viewConfig.groupByFieldKey);

  const addForm = showAdd && (
    <Card style={{ marginBottom: 24, border: '1px solid var(--accent)' }}>
      <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 16, color: 'var(--accent)' }}>
        {editingId ? `Edit ${section.name}` : `New ${section.name}`}
      </h3>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        {section.fields.filter(f => f.type !== 'formula').map(f => (
          <div key={f.key}>
            <label style={{ display: 'block', fontSize: 11, color: 'var(--muted)', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              {f.label}
            </label>
            <FieldInput field={f} value={form[f.key]} onChange={v => setForm({ ...form, [f.key]: v })} relationOptions={relationOptions[f.key]} />
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
        <button onClick={save} style={btnPrimary}>{editingId ? 'Update' : 'Create'}</button>
        <button onClick={cancel} style={btnSecondary}>Cancel</button>
      </div>
    </Card>
  );

  const entryRow = (entry: Entry, fields = section.fields) => (
    <>
      {fields.map(f => (
        <div key={f.key} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', fontSize: 12 }}>
          <span style={{ color: 'var(--muted)' }}>{f.label}</span>
          <span style={{ color: 'var(--text)' }}>{formatFieldValue(f, entry.values[f.key], relationOptions[f.key])}</span>
        </div>
      ))}
    </>
  );

  const entryCard = (entry: Entry, fields = section.fields) => (
    <Card key={entry.id}>
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 4, marginBottom: 8 }}>
        <button onClick={() => startEdit(entry)} style={iconBtn} title="Edit">✏️</button>
        <button onClick={() => remove(entry.id)} style={iconBtn} title="Delete">🗑️</button>
      </div>
      {entryRow(entry, fields)}
    </Card>
  );

  const emptyState = (
    <p style={{ color: 'var(--muted)', textAlign: 'center', padding: 48 }}>
      No entries yet. Click &quot;+ Add {section.name}&quot; to create one.
    </p>
  );

  let body: React.ReactNode;

  if ((section.viewType === 'grid_by_day' || section.viewType === 'timeline') && groupField) {
    const options = groupField.config.options ?? [];
    const groups = options.map(opt => ({
      value: opt.value,
      label: opt.label ?? opt.value,
      entries: entries.filter(e => e.values[groupField.key] === opt.value),
    }));
    const otherFields = section.fields.filter(f => f.key !== groupField.key);

    body = entries.length === 0 && groups.every(g => g.entries.length === 0) && !showAdd ? emptyState : (
      section.viewType === 'grid_by_day' ? (
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${groups.length || 1}, 1fr)`, gap: 8 }}>
          {groups.map(g => (
            <div key={g.value} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <div style={{ fontSize: 11, fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.12em', color: 'var(--muted)', padding: '8px 0', textAlign: 'center', borderBottom: '1px solid var(--border)', marginBottom: 4 }}>
                {g.label}
              </div>
              {g.entries.map(entry => (
                <div key={entry.id} style={{ padding: '6px 8px', borderRadius: 4, fontSize: 11, background: 'var(--surface)', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 4 }}>
                  <span style={{ flex: 1 }}>{otherFields[0] ? formatFieldValue(otherFields[0], entry.values[otherFields[0].key], relationOptions[otherFields[0].key]) : `#${entry.id}`}</span>
                  <button onClick={() => startEdit(entry)} style={{ ...iconBtn, fontSize: 10 }} title="Edit">✏️</button>
                  <button onClick={() => remove(entry.id)} style={{ ...iconBtn, fontSize: 10 }} title="Delete">✕</button>
                </div>
              ))}
              <button
                onClick={() => startAdd({ [groupField.key]: g.value })}
                style={{ background: 'transparent', border: '1px dashed var(--border2)', borderRadius: 4, padding: '6px', fontSize: 11, color: 'var(--muted2)', cursor: 'pointer' }}
              >
                +
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div style={{ position: 'relative', paddingLeft: 32 }}>
          <div style={{ position: 'absolute', left: 8, top: 0, bottom: 0, width: 1, background: 'var(--border2)' }} />
          {groups.map((g, i) => (
            <div key={g.value} style={{ position: 'relative', marginBottom: i < groups.length - 1 ? 32 : 0 }}>
              <div style={{ position: 'absolute', left: -32, top: 4, width: 16, height: 16, borderRadius: '50%', border: '2px solid var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <div style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--accent)' }} />
              </div>
              <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 12 }}>{g.label}</h3>
              {g.entries.map(entry => (
                <Card key={entry.id} style={{ marginBottom: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 4, marginBottom: 4 }}>
                    <button onClick={() => startEdit(entry)} style={iconBtn} title="Edit">✏️</button>
                    <button onClick={() => remove(entry.id)} style={iconBtn} title="Delete">🗑️</button>
                  </div>
                  {entryRow(entry, otherFields)}
                </Card>
              ))}
              <button onClick={() => startAdd({ [groupField.key]: g.value })} style={{ ...btnSecondary, fontSize: 11 }}>+ Add</button>
            </div>
          ))}
        </div>
      )
    );
  } else if (section.viewType === 'calculator') {
    const formulaFields = section.fields.filter(f => f.type === 'formula');
    const plainFields = section.fields.filter(f => f.type !== 'formula');
    body = entries.length === 0 ? emptyState : (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
        {entries.map(entry => (
          <Card key={entry.id}>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 4, marginBottom: 8 }}>
              <button onClick={() => startEdit(entry)} style={iconBtn} title="Edit">✏️</button>
              <button onClick={() => remove(entry.id)} style={iconBtn} title="Delete">🗑️</button>
            </div>
            {formulaFields.map(f => (
              <div key={f.key} style={{ textAlign: 'center', padding: '12px 0', marginBottom: 8, background: 'rgba(200,240,96,0.05)', borderRadius: 4 }}>
                <div style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--muted)', marginBottom: 4 }}>{f.label}</div>
                <div style={{ fontFamily: 'Syne, sans-serif', fontWeight: 800, fontSize: 28, color: 'var(--accent)' }}>
                  {formatFieldValue(f, entry.values[f.key])}
                </div>
              </div>
            ))}
            {entryRow(entry, plainFields)}
          </Card>
        ))}
      </div>
    );
  } else {
    body = entries.length === 0 ? emptyState : (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 16 }}>
        {entries.map(entry => entryCard(entry))}
      </div>
    );
  }

  return (
    <div style={{ padding: '48px 32px 80px', maxWidth: 1200, margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32 }}>
        <SectionLabel num={section.icon} text={section.name} />
        <button onClick={() => startAdd()} style={btnPrimary}>+ Add {section.name}</button>
      </div>
      {addForm}
      {body}
    </div>
  );
}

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
  background: 'none', border: 'none', cursor: 'pointer', fontSize: 12,
  padding: '2px 4px', opacity: 0.6,
};
