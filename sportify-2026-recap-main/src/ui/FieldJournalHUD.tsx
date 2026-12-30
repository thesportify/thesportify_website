import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Stamp } from 'lucide-react';
import type { Gender, PassengerData, StationPrompt } from '../types/journey';
import type { Station2DConfig } from '../types/scene2d';
import { useJourneyStore } from '../state/useJourneyStore';
import { trainAudio } from '../audio/TrainAudioEngine';

/** Vintage Brass Speedometer Dial (Station 11 — Sportify Rating 1–100). */
function VintageRatingDial({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const drag = useRef(false);
  const clamped = Math.min(100, Math.max(1, value));
  const start = 160;
  const sweep = 220;
  const angle = start + ((clamped - 1) / 99) * sweep;
  const rad = (d: number) => (d * Math.PI) / 180;
  const cx = 120;
  const cy = 96;
  const r = 74;
  const pt = (d: number, radLen = r) => ({ x: cx + Math.cos(rad(d)) * radLen, y: cy + Math.sin(rad(d)) * radLen });

  const setFromPtr = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * 240 - cx;
    const y = ((clientY - rect.top) / rect.height) * 144 - cy;
    let deg = (Math.atan2(y, x) * 180) / Math.PI;
    if (deg < 0) deg += 360;
    let rel = deg - start;
    if (rel < -90) rel += 360;
    onChange(Math.round(1 + Math.min(1, Math.max(0, rel / sweep)) * 99));
  };

  const p0 = pt(start);
  const p1 = pt(start + sweep);
  const pv = pt(angle);
  const tip = pt(angle, r - 12);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
      <svg
        ref={svgRef}
        viewBox="0 0 240 144"
        style={{ width: 'min(220px, 100%)', touchAction: 'none', cursor: 'pointer' }}
        onPointerDown={(e) => { drag.current = true; e.currentTarget.setPointerCapture(e.pointerId); setFromPtr(e.clientX, e.clientY); }}
        onPointerMove={(e) => { if (drag.current) setFromPtr(e.clientX, e.clientY); }}
        onPointerUp={() => { drag.current = false; }}
      >
        <path d={`M ${p0.x} ${p0.y} A ${r} ${r} 0 1 1 ${p1.x} ${p1.y}`} fill="none" stroke="rgba(11,28,72,0.18)" strokeWidth="12" strokeLinecap="round" />
        <path d={`M ${p0.x} ${p0.y} A ${r} ${r} 0 ${angle - start > 180 ? 1 : 0} 1 ${pv.x} ${pv.y}`} fill="none" stroke="#c93326" strokeWidth="12" strokeLinecap="round" />
        <line x1={cx} y1={cy} x2={tip.x} y2={tip.y} stroke="#0b1c48" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx={cx} cy={cy} r="7" fill="#c93326" stroke="#f4ead2" strokeWidth="2" />
        <text x={cx} y={cy + 30} textAnchor="middle" fill="#0b1c48" fontSize="34" style={{ fontFamily: 'var(--font-display)' }}>
          {clamped}
        </text>
      </svg>
      <input type="range" min={1} max={100} value={clamped} className="sportify-range" onChange={(e) => onChange(Number(e.target.value))} />
    </div>
  );
}

/**
 * Diegetic 2D Vintage Railway Ticket / Field Journal Ledger overlay.
 * Appears ONLY when the train has halted at a named Indian Railways Station Platform (`phase === 'slowmo'`).
 * Answering stamps the ticket with a crisp metallic punch click and resumes to the next month!
 */
export function FieldJournalHUD({ stations }: { stations: readonly Station2DConfig[] }) {
  const phase = useJourneyStore((s) => s.phase);
  const index = useJourneyStore((s) => s.currentStationIndex);
  const passenger = useJourneyStore((s) => s.passenger);
  const setAnswer = useJourneyStore((s) => s.setAnswer);
  const resumeFromSlowMo = useJourneyStore((s) => s.resumeFromSlowMo);
  const [unit, setUnit] = useState<'min' | 'hr'>('min');

  const station = stations[index];
  const visible = phase === 'slowmo' && Boolean(station && station.prompts.length > 0);
  if (!station) return null;

  const update = <K extends keyof PassengerData>(k: K, v: PassengerData[K]) => setAnswer(k, v);

  const handleStamp = (e: React.FormEvent) => {
    e.preventDefault();
    trainAudio.playTicketPunch();
    resumeFromSlowMo();
  };

  const renderField = (prompt: StationPrompt) => {
    const val = passenger[prompt.key];

    if (prompt.key === 'rating') {
      return <VintageRatingDial value={typeof val === 'number' ? val : 84} onChange={(n) => update('rating', n)} />;
    }

    if (prompt.key === 'dailyPlayTime') {
      const mins = typeof val === 'number' ? val : 0;
      const shown = unit === 'hr' ? +(mins / 60).toFixed(1) : mins;
      return (
        <div style={{ display: 'flex', gap: 8 }}>
          <input
            type="number"
            inputMode="decimal"
            min={0}
            max={unit === 'hr' ? 8 : 480}
            step={unit === 'hr' ? 0.5 : 5}
            placeholder={unit === 'hr' ? '1.5' : '60'}
            value={val === undefined ? '' : shown}
            onChange={(e) => {
              const raw = parseFloat(e.target.value);
              if (Number.isFinite(raw)) update('dailyPlayTime', Math.round(unit === 'hr' ? raw * 60 : raw));
            }}
            style={ledgerInput}
          />
          <div style={{ display: 'flex', border: '2px solid #0b1c48', borderRadius: 4, overflow: 'hidden' }}>
            {(['min', 'hr'] as const).map((u) => (
              <button
                key={u}
                type="button"
                onClick={() => setUnit(u)}
                className="font-mono"
                style={{
                  border: 0,
                  padding: '0 10px',
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                  background: unit === u ? '#0b1c48' : 'transparent',
                  color: unit === u ? '#f4ead2' : '#0b1c48',
                }}
              >
                {u.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      );
    }

    if (prompt.input === 'choice' && prompt.options) {
      return (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
          {prompt.options.map((opt) => {
            const active = val === opt;
            return (
              <button
                key={opt}
                type="button"
                onClick={() => { trainAudio.playTicketPunch(); update(prompt.key, opt as Gender); }}
                style={{
                  padding: '7px 13px',
                  borderRadius: 4,
                  border: '2px solid #0b1c48',
                  background: active ? '#0b1c48' : 'transparent',
                  color: active ? '#f4ead2' : '#0b1c48',
                  fontSize: 15,
                  fontWeight: 700,
                  textTransform: 'capitalize',
                  cursor: 'pointer',
                }}
              >
                {opt.replace(/-/g, ' ')}
              </button>
            );
          })}
        </div>
      );
    }

    if (prompt.input === 'boolean') {
      const pairs: [boolean, string][] =
        prompt.key === 'board2027'
          ? [[true, 'YES, BOARD 2027'], [false, 'MAYBE LATER']]
          : [[true, 'YES'], [false, 'NOT YET']];
      return (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          {pairs.map(([bv, label]) => {
            const active = val === bv;
            return (
              <button
                key={label}
                type="button"
                onClick={() => { trainAudio.playTicketPunch(); update(prompt.key, bv as never); }}
                className="font-display"
                style={{
                  padding: '9px 10px 7px',
                  borderRadius: 4,
                  border: '2px solid #0b1c48',
                  background: active ? '#c93326' : 'transparent',
                  color: active ? '#f4ead2' : '#0b1c48',
                  fontSize: 18,
                  letterSpacing: '0.06em',
                  cursor: 'pointer',
                }}
              >
                {label}
              </button>
            );
          })}
        </div>
      );
    }

    if (prompt.input === 'range') {
      const min = prompt.min ?? 0;
      const max = prompt.max ?? 100;
      const num = typeof val === 'number' ? val : Math.round((min + max) / 2);
      return (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <input type="range" min={min} max={max} value={num} className="sportify-range" onChange={(e) => update(prompt.key, Number(e.target.value) as never)} />
          <span className="font-display" style={{ fontSize: 28, color: '#c93326', minWidth: 58, textAlign: 'right' }}>
            {num}%
          </span>
        </div>
      );
    }

    if (prompt.input === 'number') {
      return (
        <input
          type="number"
          inputMode="numeric"
          min={prompt.min}
          max={prompt.max}
          placeholder={prompt.placeholder ?? ''}
          value={typeof val === 'number' ? val : ''}
          onChange={(e) => {
            const n = parseFloat(e.target.value);
            if (Number.isFinite(n)) update(prompt.key, n as never);
          }}
          style={ledgerInput}
        />
      );
    }

    return (
      <input
        type="text"
        maxLength={60}
        placeholder={prompt.placeholder ?? ''}
        value={typeof val === 'string' ? val : ''}
        onChange={(e) => update(prompt.key, e.target.value as never)}
        style={ledgerInput}
      />
    );
  };

  const hasRatingDial = station.prompts.some((p) => p.key === 'rating');

  return (
    <AnimatePresence>
      {visible && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 25,
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'center',
            padding: '74px 12px max(10px, env(safe-area-inset-bottom))',
            pointerEvents: 'none',
          }}
        >
          <motion.form
            key={`journal-${station.id}`}
            onSubmit={handleStamp}
            initial={{ opacity: 0, y: 40, rotate: -0.5 }}
            animate={{ opacity: 1, y: 0, rotate: 0 }}
            exit={{ opacity: 0, y: 34 }}
            transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
            style={{
              pointerEvents: 'auto',
              width: hasRatingDial ? 'min(480px, 100%)' : 'min(880px, 100%)',
              maxHeight: '100%',
              overflowY: 'auto',
              background: '#f4ead2',
              color: '#0b1c48',
              border: '2.5px solid #0b1c48',
              borderTop: '6px solid #E85D04',
              borderRadius: 6,
              padding: '9px 14px 10px',
              boxShadow: '0 14px 40px rgba(0,0,0,0.68), inset 0 0 0 1.5px rgba(200,154,76,0.45)',
              backgroundImage:
                'repeating-linear-gradient(0deg, rgba(110,80,30,0.035) 0px, rgba(110,80,30,0.035) 1px, transparent 1px, transparent 22px)',
            }}
          >
            {/* Compact Ticket stub header */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                borderBottom: '1.5px dashed rgba(11,28,72,0.32)',
                paddingBottom: 4,
                marginBottom: 8,
              }}
            >
              <span className="font-mono" style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.18em', color: '#c93326' }}>
                {station.fullMonth} STOP • {station.stationCode}
              </span>
              <button
                type="button"
                onClick={() => { trainAudio.playTicketPunch(); resumeFromSlowMo(); }}
                className="font-mono"
                style={{
                  border: 0,
                  background: 'none',
                  color: 'rgba(11,28,72,0.58)',
                  fontSize: 10.5,
                  textDecoration: 'underline',
                  cursor: 'pointer',
                }}
              >
                SKIP
              </button>
            </div>

            {/* Horizontal Edmondson/UTS ticket strip so the ENTIRE train stays clearly visible above! */}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'flex-end',
                gap: 10,
              }}
            >
              <div
                style={{
                  flex: '1 1 320px',
                  display: 'grid',
                  gridTemplateColumns: station.prompts.length > 1 ? 'repeat(auto-fit, minmax(170px, 1fr))' : '1fr',
                  gap: 10,
                }}
              >
                {station.prompts.map((p) => (
                  <label key={p.id} style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                    <span className="font-display" style={{ fontSize: 16.5, color: '#0b1c48', letterSpacing: '0.03em', lineHeight: 1.05 }}>
                      {p.question}
                    </span>
                    {renderField(p)}
                  </label>
                ))}
              </div>

              <button
                type="submit"
                className="font-display"
                style={{
                  flex: hasRatingDial ? '1 1 100%' : '0 0 auto',
                  height: 38,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 7,
                  padding: '2px 20px 0',
                  borderRadius: 4,
                  border: '2px solid #0b1c48',
                  background: '#0b1c48',
                  color: '#f4ead2',
                  fontSize: 19,
                  letterSpacing: '0.07em',
                  whiteSpace: 'nowrap',
                  cursor: 'pointer',
                }}
              >
                <Stamp size={16} color="#ffb46b" /> STAMP &amp; DEPART
              </button>
            </div>
          </motion.form>
        </div>
      )}
    </AnimatePresence>
  );
}

const ledgerInput: React.CSSProperties = {
  width: '100%',
  height: 36,
  padding: '0 10px',
  borderRadius: 4,
  border: '2px solid rgba(11,28,72,0.45)',
  background: 'rgba(255,255,255,0.72)',
  color: '#0b1c48',
  fontSize: 15.5,
  fontWeight: 600,
  fontFamily: 'var(--font-body)',
  outline: 'none',
};
