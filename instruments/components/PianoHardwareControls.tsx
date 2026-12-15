import { useEffect, useRef } from 'react';

interface HardwareKnobStep {
  value: number;
  label: string;
}

interface HardwareKnobProps {
  label: string;
  valueText: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  steps?: HardwareKnobStep[];
  onChange: (nextVal: number) => void;
  size?: number;
  accentColor?: string;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArc(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = Math.abs(endAngle - startAngle) <= 180 ? '0' : '1';
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 0 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

/**
 * Tactile hardware VST rotary knob styled after dark matte studio synths
 * with radial LED progress arc, brushed dial cap, natural circular polar-angle
 * rotation, scroll-wheel fine adjustment, step-click cycling, and keyboard support.
 */
export function HardwareKnob({
  label,
  valueText,
  value,
  min,
  max,
  step = 1,
  steps,
  onChange,
  size = 46,
  accentColor = '#E2A856',
}: HardwareKnobProps) {
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const dragRef = useRef<{
    cx: number;
    cy: number;
    startVal: number;
    moved: boolean;
  } | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const valueRef = useRef(value);
  valueRef.current = value;

  const range = Math.max(1e-5, max - min);
  const norm = Math.max(0, Math.min(1, (value - min) / range));
  const minDeg = -135;
  const maxDeg = 135;
  const curDeg = minDeg + norm * (maxDeg - minDeg);

  useEffect(() => {
    const commitNormalized = (nextNorm: number) => {
      const clampedNorm = Math.max(0, Math.min(1, nextNorm));
      const rawNext = min + clampedNorm * range;
      const quantized = Math.round((rawNext - min) / step) * step + min;
      const clamped = Math.max(min, Math.min(max, Number(quantized.toFixed(4))));
      onChangeRef.current(clamped);
    };

    const handleMove = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d) return;
      const dx = e.clientX - d.cx;
      const dy = e.clientY - d.cy;
      const dist = Math.hypot(dx, dy);

      // Wait until pointer leaves the dead-center radius before snapping by polar angle
      if (dist < 4) return;
      d.moved = true;

      // Polar angle in degrees where 0 = top (12 o'clock), -135 = bottom-left, +135 = bottom-right
      let deg = (Math.atan2(dx, -dy) * 180) / Math.PI;
      if (deg < minDeg) deg = minDeg;
      if (deg > maxDeg) deg = maxDeg;

      commitNormalized((deg - minDeg) / (maxDeg - minDeg));
    };

    const handleUp = () => {
      const d = dragRef.current;
      if (!d) return;
      // Clicking a stepped dial without dragging cycles cleanly to next preset stop
      if (!d.moved && steps && steps.length > 1) {
        const curIdx = steps.findIndex((s) => Math.abs(s.value - d.startVal) < step * 0.5);
        const nextIdx = (Math.max(0, curIdx) + 1) % steps.length;
        onChangeRef.current(steps[nextIdx].value);
      }
      dragRef.current = null;
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, [max, min, range, step, steps]);

  useEffect(() => {
    const el = buttonRef.current;
    if (!el) return;
    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const dir = e.deltaY < 0 || e.deltaX > 0 ? 1 : -1;
      const next = Math.max(min, Math.min(max, Number((valueRef.current + dir * step).toFixed(4))));
      onChangeRef.current(next);
    };
    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [max, min, step]);

  const cx = 24;
  const cy = 24;
  const arcR = 19.5;
  const bgArc = describeArc(cx, cy, arcR, minDeg, maxDeg);
  const fgArc = norm > 0.005 ? describeArc(cx, cy, arcR, minDeg, curDeg) : '';
  const ptrEnd = polarToCartesian(cx, cy, 12.2, curDeg);
  const ptrStart = polarToCartesian(cx, cy, 4.2, curDeg);

  return (
    <div className="flex flex-col items-center gap-0.5 select-none">
      <button
        ref={buttonRef}
        type="button"
        role="slider"
        aria-label={`${label}: ${valueText}`}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={valueText}
        onPointerDown={(e) => {
          e.preventDefault();
          const rect = e.currentTarget.getBoundingClientRect();
          dragRef.current = {
            cx: rect.left + rect.width / 2,
            cy: rect.top + rect.height / 2,
            startVal: value,
            moved: false,
          };
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
            e.preventDefault();
            onChange(Math.min(max, Number((value + step).toFixed(4))));
          } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
            e.preventDefault();
            onChange(Math.max(min, Number((value - step).toFixed(4))));
          }
        }}
        title={`${label}: ${valueText} (вращайте по кругу или колёсиком${steps ? ', клик — следующий шаг' : ''})`}
        className="group relative flex touch-none items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E2A856] cursor-grab active:cursor-grabbing"
        style={{ width: size, height: size }}
      >
        <svg viewBox="0 0 48 48" className="h-full w-full overflow-visible">
          {/* Outer inactive bezel arc */}
          <path
            d={bgArc}
            fill="none"
            stroke="#2B2824"
            strokeWidth="2.8"
            strokeLinecap="round"
          />

          {/* Discrete step ticks if stepped knob */}
          {steps &&
            steps.map((s) => {
              const tNorm = Math.max(0, Math.min(1, (s.value - min) / range));
              const tDeg = minDeg + tNorm * (maxDeg - minDeg);
              const tp = polarToCartesian(cx, cy, 22.8, tDeg);
              const isAct = Math.abs(s.value - value) < step * 0.5;
              return (
                <circle
                  key={s.value}
                  cx={tp.x}
                  cy={tp.y}
                  r={isAct ? 1.55 : 0.95}
                  fill={isAct ? accentColor : '#57524A'}
                />
              );
            })}

          {/* Glowing gold progress arc */}
          {fgArc && (
            <path
              d={fgArc}
              fill="none"
              stroke={accentColor}
              strokeWidth="2.8"
              strokeLinecap="round"
            />
          )}

          {/* Dark warm charcoal matte rotary dial body */}
          <circle
            cx={cx}
            cy={cy}
            r="14.5"
            fill="#1B1917"
            stroke="#3D3831"
            strokeWidth="1.2"
          />
          <circle
            cx={cx}
            cy={cy}
            r="12"
            fill="#23201D"
            className="transition-colors group-hover:fill-[#2C2824]"
          />

          {/* Warm cream rotary indicator needle */}
          <line
            x1={ptrStart.x}
            y1={ptrStart.y}
            x2={ptrEnd.x}
            y2={ptrEnd.y}
            stroke="#FEF3C7"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <circle cx={cx} cy={cy} r="1.6" fill="#57524A" />
        </svg>
      </button>

      <span className="text-[9px] font-bold uppercase tracking-[0.12em] text-zinc-400">
        {label}
      </span>
      <span
        className="whitespace-nowrap font-mono text-[9.5px] sm:text-[10px] font-semibold leading-none"
        style={{ color: accentColor }}
      >
        {valueText}
      </span>
    </div>
  );
}

interface LedSwitchProps {
  label: string;
  active: boolean;
  onClick: () => void;
  title?: string;
  accentColor?: string;
  className?: string;
}

/**
 * Hardware VST LED micro-toggle switch with warm gold illuminated square diode.
 */
export function HardwareLedSwitch({
  label,
  active,
  onClick,
  title,
  accentColor = '#E2A856',
  className = '',
}: LedSwitchProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      title={title}
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer ${
        active
          ? 'border-[#4A4236] bg-[#211E19] text-[#FEF3C7] shadow-inner'
          : 'border-[#272420] bg-[#131210] text-zinc-400 hover:border-[#3A352E] hover:text-zinc-200'
      } ${className}`}
    >
      <span
        className="h-2 w-2 rounded-[2px] transition-all"
        style={{
          backgroundColor: active ? accentColor : '#302C27',
          boxShadow: active ? `0 0 6px ${accentColor}` : 'none',
        }}
      />
      <span>{label}</span>
    </button>
  );
}
