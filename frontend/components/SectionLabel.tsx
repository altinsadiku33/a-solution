interface SectionLabelProps {
  num: string;
  text: string;
}

export default function SectionLabel({ num, text }: SectionLabelProps) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 32 }}>
      <span
        style={{
          fontFamily: 'DM Mono, monospace',
          fontSize: 11,
          fontWeight: 500,
          textTransform: 'uppercase',
          letterSpacing: '0.12em',
          color: 'var(--muted)',
          whiteSpace: 'nowrap',
        }}
      >
        {num}
      </span>
      <span
        style={{
          fontFamily: 'DM Mono, monospace',
          fontSize: 11,
          fontWeight: 500,
          textTransform: 'uppercase',
          letterSpacing: '0.12em',
          color: 'var(--muted)',
          whiteSpace: 'nowrap',
        }}
      >
        {text}
      </span>
      <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
    </div>
  );
}
