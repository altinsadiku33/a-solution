import { CSSProperties, ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  style?: CSSProperties;
  onClick?: () => void;
}

export default function Card({ children, style, onClick }: CardProps) {
  return (
    <div
      onClick={onClick}
      style={{
        background: 'var(--surface)',
        border: '1px solid var(--border)',
        borderRadius: 4,
        padding: 24,
        cursor: onClick ? 'pointer' : undefined,
        transition: 'border-color 0.2s',
        ...style,
      }}
    >
      {children}
    </div>
  );
}
