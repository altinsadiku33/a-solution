'use client';

import { useState } from 'react';
import SectionLabel from '@/components/SectionLabel';
import Card from '@/components/Card';

export default function Income() {
  const [btHours, setBtHours] = useState(40);
  const [btRate, setBtRate] = useState(30);
  const [j2Hours, setJ2Hours] = useState(40);
  const [j2Rate, setJ2Rate] = useState(35);
  const [expenses, setExpenses] = useState(1600);

  const btIncome = Math.round(btHours * btRate * 52 / 12);
  const j2Income = Math.round(j2Hours * j2Rate * 52 / 12);
  const gross = btIncome + j2Income;
  const tax = Math.round(gross * 0.09);
  const net = gross - tax;
  const savings = net - expenses;
  const monthsTo50k = savings > 0 ? (50000 / savings).toFixed(1) : '∞';
  const sixMo = savings * 6;
  const twelveMo = savings * 12;

  const sliders = [
    { label: 'BeeTeechy hours/week', value: btHours, set: setBtHours, min: 20, max: 60, step: 1, display: String(btHours), color: 'var(--accent)' },
    { label: 'BeeTeechy rate ($/hr)', value: btRate, set: setBtRate, min: 25, max: 60, step: 1, display: `$${btRate}`, color: 'var(--accent)' },
    { label: 'Second job hours/week', value: j2Hours, set: setJ2Hours, min: 0, max: 40, step: 1, display: String(j2Hours), color: 'var(--blue)' },
    { label: 'Second job rate ($/hr)', value: j2Rate, set: setJ2Rate, min: 25, max: 70, step: 1, display: `$${j2Rate}`, color: 'var(--blue)' },
    { label: 'Monthly expenses (€)', value: expenses, set: setExpenses, min: 800, max: 3000, step: 100, display: `€${expenses.toLocaleString()}`, color: 'var(--coral)' },
  ];

  return (
    <div style={{ padding: '48px 32px 80px', maxWidth: 1200, margin: '0 auto' }}>
      <SectionLabel num="02" text="Interactive Calculator" />

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
        <Card>
          <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 24 }}>Parameters</h3>
          {sliders.map(s => (
            <div key={s.label} style={{ marginBottom: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <label style={{ color: 'var(--muted)', fontSize: 12 }}>{s.label}</label>
                <span style={{ color: s.color, fontWeight: 500 }}>{s.display}</span>
              </div>
              <input
                type="range"
                min={s.min}
                max={s.max}
                step={s.step}
                value={s.value}
                onChange={e => s.set(Number(e.target.value))}
              />
            </div>
          ))}
        </Card>

        <Card style={{ borderColor: 'var(--accent)' }}>
          <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 24 }}>Projections</h3>

          {[
            { label: 'BeeTeechy income', value: `$${btIncome.toLocaleString()}`, color: 'var(--accent)' },
            { label: 'Second job income', value: `$${j2Income.toLocaleString()}`, color: 'var(--blue)' },
            { label: 'Total gross', value: `$${gross.toLocaleString()}`, color: 'var(--text)', bold: true },
            { label: 'Kosovo 9% tax', value: `−$${tax.toLocaleString()}`, color: 'var(--coral)' },
            { label: 'Expenses', value: `−€${expenses.toLocaleString()}`, color: 'var(--coral)' },
          ].map(row => (
            <div
              key={row.label}
              style={{
                display: 'flex', justifyContent: 'space-between',
                padding: '8px 0', borderBottom: '1px solid var(--border)',
              }}
            >
              <span style={{ color: row.bold ? 'var(--text)' : 'var(--muted)', fontWeight: row.bold ? 500 : 400 }}>{row.label}</span>
              <span style={{ color: row.color, fontWeight: row.bold ? 500 : 400 }}>{row.value}</span>
            </div>
          ))}

          <div style={{ marginTop: 24, padding: 20, background: 'rgba(200,240,96,0.05)', borderRadius: 4, textAlign: 'center' }}>
            <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.12em', color: 'var(--muted)', marginBottom: 8 }}>
              Monthly Savings
            </div>
            <div style={{ fontFamily: 'Syne, sans-serif', fontWeight: 800, fontSize: 36, color: 'var(--accent)' }}>
              ${savings.toLocaleString()}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginTop: 20 }}>
            {[
              { label: 'Months to €50k', value: monthsTo50k, color: 'var(--gold)' },
              { label: '6-Month', value: `$${(sixMo / 1000).toFixed(1)}k`, color: 'var(--teal)' },
              { label: '12-Month', value: `$${(twelveMo / 1000).toFixed(1)}k`, color: 'var(--teal)' },
            ].map(box => (
              <div
                key={box.label}
                style={{
                  textAlign: 'center', padding: 12, background: 'var(--surface)',
                  border: '1px solid var(--border)', borderRadius: 4,
                }}
              >
                <div style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--muted)', marginBottom: 4 }}>
                  {box.label}
                </div>
                <div style={{ fontFamily: 'Syne', fontWeight: 700, fontSize: 20, color: box.color }}>{box.value}</div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
