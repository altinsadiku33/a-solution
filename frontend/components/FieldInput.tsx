'use client';

import { FieldDef } from '@/lib/sections';

export interface RelationOption {
  value: number;
  label: string;
}

const inputStyle: React.CSSProperties = {
  background: 'var(--bg)', border: '1px solid var(--border2)', borderRadius: 4,
  padding: '8px 12px', color: 'var(--text)', fontSize: 13, outline: 'none',
  width: '100%', fontFamily: 'inherit',
};

export function FieldInput({
  field, value, onChange, relationOptions,
}: {
  field: FieldDef;
  value: unknown;
  onChange: (value: unknown) => void;
  relationOptions?: RelationOption[];
}) {
  switch (field.type) {
    case 'text':
      return <input style={inputStyle} value={(value as string) ?? ''} onChange={e => onChange(e.target.value)} />;
    case 'number':
    case 'currency':
      return <input type="number" style={inputStyle} value={(value as number) ?? ''} onChange={e => onChange(e.target.value === '' ? undefined : Number(e.target.value))} />;
    case 'percent':
      return (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <input
            type="range" min={0} max={100} step={1}
            value={(value as number) ?? 0}
            onChange={e => onChange(Number(e.target.value))}
            style={{ flex: 1 }}
          />
          <span style={{ color: 'var(--accent)', fontSize: 12, minWidth: 32 }}>{(value as number) ?? 0}%</span>
        </div>
      );
    case 'date':
      return <input type="date" style={inputStyle} value={(value as string) ?? ''} onChange={e => onChange(e.target.value)} />;
    case 'boolean':
      return (
        <input
          type="checkbox"
          checked={Boolean(value)}
          onChange={e => onChange(e.target.checked)}
          style={{ width: 16, height: 16 }}
        />
      );
    case 'select': {
      const options = field.config.options ?? [];
      return (
        <select style={inputStyle} value={(value as string) ?? ''} onChange={e => onChange(e.target.value)}>
          <option value="">—</option>
          {options.map(o => <option key={o.value} value={o.value}>{o.label ?? o.value}</option>)}
        </select>
      );
    }
    case 'relation': {
      const options = relationOptions ?? [];
      if (field.config.cardinality === 'many') {
        const selected = new Set(Array.isArray(value) ? (value as number[]) : []);
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 120, overflowY: 'auto' }}>
            {options.length === 0 && <span style={{ color: 'var(--muted2)', fontSize: 12 }}>No entries yet in the linked section</span>}
            {options.map(o => (
              <label key={o.value} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text)' }}>
                <input
                  type="checkbox"
                  checked={selected.has(o.value)}
                  onChange={e => {
                    const next = new Set(selected);
                    if (e.target.checked) next.add(o.value); else next.delete(o.value);
                    onChange(Array.from(next));
                  }}
                />
                {o.label}
              </label>
            ))}
          </div>
        );
      }
      return (
        <select
          style={inputStyle}
          value={(value as number) ?? ''}
          onChange={e => onChange(e.target.value ? Number(e.target.value) : undefined)}
        >
          <option value="">—</option>
          {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      );
    }
    case 'formula':
      return <span style={{ color: 'var(--muted2)', fontSize: 12 }}>Computed automatically</span>;
    default:
      return null;
  }
}

export function formatFieldValue(field: FieldDef, value: unknown, relationOptions?: RelationOption[]): string {
  if (value === undefined || value === null || value === '') return '—';
  switch (field.type) {
    case 'currency':
      return `€${Number(value).toLocaleString()}`;
    case 'percent':
      return `${value}%`;
    case 'boolean':
      return value ? 'Yes' : 'No';
    case 'select': {
      const opt = field.config.options?.find(o => o.value === value);
      return opt?.label ?? String(value);
    }
    case 'relation': {
      const ids = Array.isArray(value) ? (value as number[]) : [value as number];
      const labels = ids.map(id => relationOptions?.find(o => o.value === id)?.label ?? `#${id}`);
      return labels.join(', ');
    }
    default:
      return String(value);
  }
}
