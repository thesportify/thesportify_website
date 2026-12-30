import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import type { Gender, PassengerData, StationConfig, StationPrompt } from '../types/journey';
import { useJourneyStore } from '../state/useJourneyStore';
import { audioEngine } from '../engine/AudioEngine';

/** Tactile interactive 1–100 SVG Speedometer Dial for Station 11 (Sportify Rating). */
function SpeedometerDial({ value, onChange }: { value: number; onChange: (next: number) => void }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const dragging = useRef(false);

  const clamped = Math.min(100, Math.max(1, value));
  // Arc sweeps 220° from -200° to +20° (in standard SVG coords, 0° = right)
  const startDeg = 160;
  const sweepDeg = 220;
  const angleDeg = startDeg + ((clamped - 1) / 99) * sweepDeg;
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const cx = 130;
  const cy = 112;
  const r = 88;

  const arcPoint = (deg: number, radius = r) => ({
    x: cx + Math.cos(rad(deg)) * radius,
    y: cy + Math.sin(rad(deg)) * radius,
  });

  const pStart = arcPoint(startDeg);
  const pEnd = arcPoint(startDeg + sweepDeg);
  const pVal = arcPoint(angleDeg);
  const largeBg = sweepDeg > 180 ? 1 : 0;
  const largeVal = angleDeg - startDeg > 180 ? 1 : 0;

  const needleTip = arcPoint(angleDeg, r - 14);
  const tierColor = clamped >= 85 ? '#f5b82e' : clamped >= 60 ? '#2fbf9b' : '#ff7a14';
  const tierLabel = clamped >= 85 ? 'ELITE SEASON' : clamped >= 60 ? 'SOLID RUN' : 'KEEP PUSHING';

  const setFromPointer = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * 260 - cx;
    const y = ((clientY - rect.top) / rect.height) * 168 - cy;
    let deg = (Math.atan2(y, x) * 180) / Math.PI;
    if (deg < 0) deg += 360;
    // Map [160..360..20] into [0..220]
    let rel = deg - startDeg;
    if (rel < -90) rel += 360;
    const pct = Math.min(1, Math.max(0, rel / sweepDeg));
    onChange(Math.round(1 + pct * 99));
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
      <svg
        ref={svgRef}
        viewBox="0 0 260 168"
        style={{ width: 'min(260px, 100%)', touchAction: 'none', cursor: 'pointer', overflow: 'visible' }}
        onPointerDown={(e) => {
          dragging.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          setFromPointer(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (dragging.current) setFromPointer(e.clientX, e.clientY);
        }}
        onPointerUp={() => {
          dragging.current = false;
        }}
      >
        {/* Background track */}
        <path
          d={`M ${pStart.x} ${pStart.y} A ${r} ${r} 0 ${largeBg} 1 ${pEnd.x} ${pEnd.y}`}
          fill="none"
          stroke="rgba(247,239,220,0.16)"
          strokeWidth={14}
          strokeLinecap="round"
        />
        {/* Active arc */}
        <path
          d={`M ${pStart.x} ${pStart.y} A ${r} ${r} 0 ${largeVal} 1 ${pVal.x} ${pVal.y}`}
          fill="none"
          stroke={tierColor}
          strokeWidth={14}
          strokeLinecap="round"
          style={{ filter: `drop-shadow(0 0 10px ${tierColor})` }}
        />
        {/* Tick marks */}
        {Array.from({ length: 11 }, (_, i) => {
          const deg = startDeg + (i / 10) * sweepDeg;
          const a = arcPoint(deg, r - 18);
          const b = arcPoint(deg, r - 9);
          return (
            <line
              key={i}
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              stroke="rgba(247,239,220,0.5)"
              strokeWidth={i % 5 === 0 ? 3 : 1.5}
            />
          );
        })}
        {/* Rotating Needle */}
        <line
          x1={cx}
          y1={cy}
          x2={needleTip.x}
          y2={needleTip.y}
          stroke="#f7efdc"
          strokeWidth={4}
          strokeLinecap="round"
        />
        <circle cx={cx} cy={cy} r={8} fill={tierColor} stroke="#050816" strokeWidth={2.5} />
        {/* Numeric readout */}
        <text
          x={cx}
          y={cy + 36}
          textAnchor="middle"
          fill="#f7efdc"
          fontSize="44"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          {clamped}
        </text>
        <text
          x={cx}
          y={cy + 54}
          textAnchor="middle"
          fill={tierColor}
          fontSize="12"
          fontWeight="700"
          letterSpacing="2"
          style={{ fontFamily: 'var(--font-mono)' }}
        >
          {tierLabel}
        </text>
      </svg>
      <input
        type="range"
        min={1}
        max={100}
        value={clamped}
        aria-label="Sportify rating from 1 to 100"
        className="sportify-range"
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}

export function LetterboxHUD({ stations }: { stations: readonly StationConfig[] }) {
  const phase = useJourneyStore((s) => s.phase);
  const index = useJourneyStore((s) => s.currentStationIndex);
  const passenger = useJourneyStore((s) => s.passenger);
  const setAnswer = useJourneyStore((s) => s.setAnswer);
  const resumeFromSlowMo = useJourneyStore((s) => s.resumeFromSlowMo);
  const [timeUnit, setTimeUnit] = useState<'min' | 'hr'>('min');

  const station = stations[index];
  const visible = phase === 'slowmo' && Boolean(station && station.prompts.length > 0);

  // Subtle arrival chime when slowing down into a station
  useEffect(() => {
    if (visible) audioEngine.playChime();
  }, [visible, index]);

  if (!station) return null;

  const updateValue = <K extends keyof PassengerData>(key: K, value: PassengerData[K]) => {
    setAnswer(key, value);
  };

  const handleContinue = (e: React.FormEvent) => {
    e.preventDefault();
    audioEngine.playTick();
    resumeFromSlowMo();
  };

  const renderPrompt = (prompt: StationPrompt) => {
    const val = passenger[prompt.key];

    if (prompt.key === 'rating') {
      const currentRating = typeof val === 'number' ? val : 82;
      return (
        <SpeedometerDial
          value={currentRating}
          onChange={(next) => updateValue('rating', next)}
        />
      );
    }

    if (prompt.key === 'dailyPlayTime') {
      const mins = typeof val === 'number' ? val : 0;
      const shown = timeUnit === 'hr' ? +(mins / 60).toFixed(1) : mins;
      return (
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <input
            type="number"
            inputMode="decimal"
            min={0}
            max={timeUnit === 'hr' ? 8 : 480}
            step={timeUnit === 'hr' ? 0.5 : 5}
            placeholder={timeUnit === 'hr' ? '1.5' : '60'}
            value={val === undefined ? '' : shown}
            onChange={(e) => {
              const raw = parseFloat(e.target.value);
              if (Number.isFinite(raw)) {
                updateValue('dailyPlayTime', Math.round(timeUnit === 'hr' ? raw * 60 : raw));
              }
            }}
            style={inputStyle}
          />
          <div style={{ display: 'flex', borderRadius: 10, overflow: 'hidden', border: '1px solid var(--border)' }}>
            {(['min', 'hr'] as const).map((u) => (
              <button
                key={u}
                type="button"
                onClick={() => setTimeUnit(u)}
                style={{
                  padding: '10px 12px',
                  border: 0,
                  cursor: 'pointer',
                  fontSize: 15,
                  fontWeight: 600,
                  background: timeUnit === u ? '#ff7a14' : 'rgba(255,255,255,0.06)',
                  color: timeUnit === u ? '#050816' : '#f7efdc',
                }}
              >
                {u}
              </button>
            ))}
          </div>
        </div>
      );
    }

    if (prompt.input === 'choice' && prompt.options) {
      return (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {prompt.options.map((opt) => {
            const active = val === opt;
            return (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  audioEngine.playTick();
                  updateValue(prompt.key, opt as Gender);
                }}
                style={{
                  padding: '9px 14px',
                  borderRadius: 999,
                  border: `1.5px solid ${active ? '#ff7a14' : 'rgba(247,239,220,0.22)'}`,
                  background: active ? '#ff7a14' : 'rgba(247,239,220,0.06)',
                  color: active ? '#050816' : '#f7efdc',
                  fontSize: 16,
                  fontWeight: 600,
                  cursor: 'pointer',
                  textTransform: 'capitalize',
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
      const choices: [boolean, string][] =
        prompt.key === 'board2027'
          ? [
              [true, 'Yes, board 2027!'],
              [false, 'Maybe later'],
            ]
          : [
              [true, 'Yes!'],
              [false, 'Not yet'],
            ];
      return (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          {choices.map(([boolVal, label]) => {
            const active = val === boolVal;
            return (
              <button
                key={label}
                type="button"
                onClick={() => {
                  audioEngine.playTick();
                  updateValue(prompt.key, boolVal as never);
                }}
                style={{
                  padding: '12px 14px',
                  borderRadius: 12,
                  border: `1.5px solid ${active ? '#ff7a14' : 'rgba(247,239,220,0.22)'}`,
                  background: active ? '#ff7a14' : 'rgba(247,239,220,0.06)',
                  color: active ? '#050816' : '#f7efdc',
                  fontSize: 17,
                  fontWeight: 700,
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
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <input
            type="range"
            min={min}
            max={max}
            value={num}
            className="sportify-range"
            onChange={(e) => updateValue(prompt.key, Number(e.target.value) as never)}
          />
          <span
            className="font-display"
            style={{ fontSize: 30, color: '#ffb46b', minWidth: 62, textAlign: 'right' }}
          >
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
            const parsed = parseFloat(e.target.value);
            if (Number.isFinite(parsed)) {
              updateValue(prompt.key, parsed as never);
            }
          }}
          style={inputStyle}
        />
      );
    }

    return (
      <input
        type="text"
        maxLength={60}
        placeholder={prompt.placeholder ?? ''}
        value={typeof val === 'string' ? val : ''}
        onChange={(e) => updateValue(prompt.key, e.target.value as never)}
        style={inputStyle}
      />
    );
  };

  return (
    <AnimatePresence>
      {visible && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 24,
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'center',
            padding: '84px 12px max(18px, env(safe-area-inset-bottom))',
            pointerEvents: 'none',
          }}
        >
          <motion.div
            key={`hud-${station.id}`}
            initial={{ opacity: 0, y: 42 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 36 }}
            transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
            style={{
              width: 'min(520px, 100%)',
              maxHeight: '100%',
              overflowY: 'auto',
              pointerEvents: 'auto',
            }}
          >
            <form
              onSubmit={handleContinue}
              style={{
                background: 'rgba(8, 12, 26, 0.86)',
                backdropFilter: 'blur(16px)',
                border: '1px solid rgba(247, 239, 220, 0.22)',
                borderTop: '3px solid #ff7a14',
                borderRadius: 18,
                padding: '18px 18px 16px',
                boxShadow: '0 18px 50px rgba(0, 0, 0, 0.65)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <span
                  className="font-mono"
                  style={{ fontSize: 11, letterSpacing: '0.18em', color: '#ffb46b', textTransform: 'uppercase' }}
                >
                  {station.month} STOP • SLOW MOTION
                </span>
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playTick();
                    resumeFromSlowMo();
                  }}
                  style={{
                    border: 0,
                    background: 'none',
                    color: 'rgba(247,239,220,0.58)',
                    fontSize: 14,
                    textDecoration: 'underline',
                    cursor: 'pointer',
                    padding: '2px 4px',
                  }}
                >
                  Skip
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
                {station.prompts.map((prompt) => (
                  <label key={prompt.id} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <span className="font-display" style={{ fontSize: 22, color: '#f7efdc', letterSpacing: '0.03em' }}>
                      {prompt.question}
                    </span>
                    {renderPrompt(prompt)}
                  </label>
                ))}
              </div>

              <button
                type="submit"
                className="font-display"
                style={{
                  marginTop: 14,
                  width: '100%',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  padding: '11px 20px 9px',
                  borderRadius: 12,
                  border: 0,
                  background: 'linear-gradient(135deg, #ff902e, #ff6b14)',
                  color: '#050816',
                  fontSize: 23,
                  letterSpacing: '0.05em',
                  cursor: 'pointer',
                }}
              >
                Continue Journey <ArrowRight size={18} strokeWidth={2.5} />
              </button>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  height: 44,
  padding: '0 14px',
  borderRadius: 10,
  border: '1px solid rgba(247, 239, 220, 0.24)',
  background: 'rgba(247, 239, 220, 0.06)',
  color: '#f7efdc',
  fontSize: 18,
  fontFamily: 'var(--font-body)',
  outline: 'none',
};
