import { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';

interface VoiceVolumeButtonProps {
  soundOn: boolean;
  volume: number;
  onToggleSound: () => void;
  onChangeVolume: (nextVol: number) => void;
  isOpen?: boolean;
  onOpenChange?: (nextOpen: boolean) => void;
  sizeClass?: string;
}

/**
 * Circular sound toggle button with a vertical volume popover directly beneath the icon.
 * Unmounts the popover completely when closed so hidden hitboxes never intercept taps on mobile pills below.
 */
export function VoiceVolumeButton({
  soundOn,
  volume,
  onToggleSound,
  onChangeVolume,
  isOpen,
  onOpenChange,
  sizeClass = 'h-9 w-9',
}: VoiceVolumeButtonProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = isOpen !== undefined;
  const open = (isControlled ? isOpen : internalOpen) && soundOn;

  const setOpen = (next: boolean) => {
    if (!isControlled) setInternalOpen(next);
    onOpenChange?.(next);
  };

  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const lastPointerTypeRef = useRef<string>('mouse');

  useEffect(() => {
    if (!soundOn && open) {
      setOpen(false);
    }
  }, [soundOn, open]);

  // Self-managed click-outside handler when used standalone (e.g. homepage preview)
  useEffect(() => {
    if (isControlled || !open) return;
    const onOutside = (e: PointerEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setInternalOpen(false);
      }
    };
    window.addEventListener('pointerdown', onOutside, { capture: true });
    return () => window.removeEventListener('pointerdown', onOutside, { capture: true });
  }, [isControlled, open]);

  const updateVolumeFromClientY = (clientY: number) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const ratio = (rect.bottom - clientY) / Math.max(1, rect.height);
    const clamped = Math.max(0, Math.min(1, Math.round(ratio * 50) / 50));
    onChangeVolume(clamped);
  };

  const pct = Math.round(volume * 100);
  const supportsHover =
    typeof window !== 'undefined' && (window.matchMedia?.('(hover: hover)').matches ?? true);

  return (
    <div
      ref={wrapperRef}
      onMouseEnter={() => {
        if (supportsHover && lastPointerTypeRef.current !== 'touch' && soundOn) {
          setOpen(true);
        }
      }}
      onMouseLeave={() => {
        if (supportsHover && lastPointerTypeRef.current !== 'touch') {
          setOpen(false);
        }
      }}
      className="relative flex items-center justify-center"
    >
      <button
        type="button"
        onPointerDown={(e) => {
          lastPointerTypeRef.current = e.pointerType || 'mouse';
        }}
        onClick={() => {
          const isTouch = lastPointerTypeRef.current === 'touch' || !supportsHover;
          if (isTouch) {
            if (!soundOn) {
              onToggleSound();
              setOpen(true);
            } else if (!open) {
              setOpen(true);
            } else {
              onToggleSound();
              setOpen(false);
            }
            return;
          }
          onToggleSound();
          setOpen(!soundOn);
        }}
        aria-label={soundOn ? 'Управление громкостью и отключение звука' : 'Включить звук'}
        aria-pressed={soundOn}
        aria-expanded={open}
        title={soundOn ? 'Громкость / Выключить звук' : 'Включить звук'}
        className={`pointer-events-auto inline-flex ${sizeClass} shrink-0 items-center justify-center rounded-full border shadow-xl transition-all cursor-pointer ${
          soundOn
            ? 'border-emerald-300/85 bg-emerald-500 text-zinc-950 ring-2 ring-emerald-400/45 shadow-emerald-500/40 hover:bg-emerald-400'
            : 'border-rose-300/75 bg-rose-500/92 text-white ring-2 ring-rose-400/35 shadow-rose-500/35 hover:bg-rose-400'
        }`}
      >
        {soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
      </button>

      {open && (
        <div className="pointer-events-auto absolute top-full right-5 z-50 pt-1.5 sm:left-1/2 sm:right-auto sm:-translate-x-1/2">
          <div className="flex flex-col items-center gap-1.5 rounded-2xl border border-white/20 bg-[#1b1010]/98 px-2.5 py-2.5 shadow-2xl lg:backdrop-blur-md">
            <span className="font-mono text-[10px] font-bold leading-none text-emerald-300">
              {pct}%
            </span>
            <div
              ref={trackRef}
              role="slider"
              tabIndex={0}
              aria-label="Громкость звука"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={pct}
              onPointerDown={(e) => {
                e.preventDefault();
                e.currentTarget.setPointerCapture(e.pointerId);
                updateVolumeFromClientY(e.clientY);
              }}
              onPointerMove={(e) => {
                if (e.buttons > 0) updateVolumeFromClientY(e.clientY);
              }}
              onKeyDown={(e) => {
                if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
                  e.preventDefault();
                  onChangeVolume(Math.min(1, Number((volume + 0.04).toFixed(2))));
                } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
                  e.preventDefault();
                  onChangeVolume(Math.max(0, Number((volume - 0.04).toFixed(2))));
                }
              }}
              className="relative flex h-20 w-7 touch-none items-end justify-center rounded-full cursor-ns-resize select-none"
            >
              <div className="relative h-full w-2 overflow-hidden rounded-full bg-zinc-800">
                <div
                  className="absolute inset-x-0 bottom-0 rounded-full bg-gradient-to-t from-emerald-500 to-emerald-300"
                  style={{ height: `${pct}%` }}
                />
              </div>
              <div
                className="pointer-events-none absolute left-1/2 h-3.5 w-3.5 -translate-x-1/2 translate-y-1/2 rounded-full border-2 border-[#160b0a] bg-emerald-300 shadow"
                style={{ bottom: `${pct}%` }}
              />
            </div>
            <button
              type="button"
              onClick={() => {
                onToggleSound();
                setOpen(false);
              }}
              aria-label="Выключить звук"
              title="Выключить звук"
              className="mt-0.5 inline-flex h-6 w-6 items-center justify-center rounded-full bg-rose-500/90 text-white transition-colors hover:bg-rose-400 cursor-pointer"
            >
              <VolumeX className="h-3 w-3" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
