import { useRef } from 'react';

interface TouchSafeRangeProps {
  min: number;
  max: number;
  step?: number;
  value: number;
  onChange: (nextVal: number) => void;
  ariaLabel?: string;
  accentColor?: string;
  className?: string;
}

function clampAndSnap(raw: number, min: number, max: number, step: number): number {
  const clamped = Math.max(min, Math.min(max, raw));
  const steps = Math.round((clamped - min) / step);
  const snapped = min + steps * step;
  const decimals = step.toString().includes('.') ? step.toString().split('.')[1].length : 0;
  return Number(Math.max(min, Math.min(max, snapped)).toFixed(decimals));
}

/**
 * Scroll-safe horizontal slider:
 * - Mouse pointers adjust immediately on pointer down/drag.
 * - Touch pointers ignore vertical swipe gestures (allowing smooth page scroll via touch-pan-y)
 *   and only update value on horizontal drag (> 8px) or a clean stationary tap.
 */
export function TouchSafeRange({
  min,
  max,
  step = 1,
  value,
  onChange,
  ariaLabel,
  accentColor = '#e8c498',
  className = '',
}: TouchSafeRangeProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{
    active: boolean;
    pointerId: number;
    isTouch: boolean;
    engaged: boolean;
    aborted: boolean;
    startX: number;
    startY: number;
  }>({
    active: false,
    pointerId: -1,
    isTouch: false,
    engaged: false,
    aborted: false,
    startX: 0,
    startY: 0,
  });

  const valueFromClientX = (clientX: number) => {
    const el = trackRef.current;
    if (!el) return value;
    const rect = el.getBoundingClientRect();
    const ratio = (clientX - rect.left) / Math.max(1, rect.width);
    return clampAndSnap(min + ratio * (max - min), min, max, step);
  };

  const pct = max > min ? Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100)) : 0;

  return (
    <div
      ref={trackRef}
      role="slider"
      tabIndex={0}
      aria-label={ariaLabel}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      onPointerDown={(e) => {
        const isTouch = e.pointerType !== 'mouse';
        dragRef.current = {
          active: true,
          pointerId: e.pointerId,
          isTouch,
          engaged: !isTouch,
          aborted: false,
          startX: e.clientX,
          startY: e.clientY,
        };
        if (!isTouch) {
          e.currentTarget.setPointerCapture(e.pointerId);
          onChange(valueFromClientX(e.clientX));
        }
      }}
      onPointerMove={(e) => {
        const d = dragRef.current;
        if (!d.active || d.pointerId !== e.pointerId || d.aborted) return;
        if (!d.engaged) {
          const dx = Math.abs(e.clientX - d.startX);
          const dy = Math.abs(e.clientY - d.startY);
          if (dy > 6 && dy >= dx * 0.9) {
            // Vertical scroll gesture: release immediately without changing slider
            d.aborted = true;
            d.active = false;
            return;
          }
          if (dx > 8 && dx > dy * 1.25) {
            d.engaged = true;
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              // ignore capture error if pointer already released
            }
          } else {
            return;
          }
        }
        onChange(valueFromClientX(e.clientX));
      }}
      onPointerUp={(e) => {
        const d = dragRef.current;
        if (d.active && d.pointerId === e.pointerId && !d.aborted && !d.engaged) {
          const dx = Math.abs(e.clientX - d.startX);
          const dy = Math.abs(e.clientY - d.startY);
          if (dx < 6 && dy < 6) {
            onChange(valueFromClientX(e.clientX));
          }
        }
        d.active = false;
      }}
      onPointerCancel={() => {
        dragRef.current.active = false;
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
          e.preventDefault();
          onChange(clampAndSnap(value + step, min, max, step));
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
          e.preventDefault();
          onChange(clampAndSnap(value - step, min, max, step));
        }
      }}
      className={`relative flex h-11 lg:h-6 w-full touch-pan-y select-none items-center cursor-pointer ${className}`}
    >
      <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-zinc-700/80">
        <div
          className="h-full rounded-full"
          style={{ width: `${pct}%`, backgroundColor: accentColor }}
        />
      </div>
      <div
        className="pointer-events-none absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#160b0a] shadow-md transition-transform"
        style={{ left: `${pct}%`, backgroundColor: accentColor }}
      />
    </div>
  );
}
