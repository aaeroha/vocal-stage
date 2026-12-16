import { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { createFrameLimiter, mobileBudget } from '../../../src/mobile';
import type { VoiceAnatomyState } from './types';

interface VoiceFoldsPiPProps {
  state: VoiceAnatomyState;
  compact: boolean;
  onToggle: () => void;
  onFocusTopView: () => void;
}

/**
 * High-DPI Stroboscopic Top-Down Vocal Folds PiP ("Связки сверху"):
 * Clicking the header collapses/expands smoothly into a slim single-line pill;
 * clicking directly on the vocal folds preview focuses the 3D top-down camera.
 */
export function VoiceFoldsPiP({ state, compact, onToggle, onFocusTopView }: VoiceFoldsPiPProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  const [open, setOpen] = useState(true);
  const expanded = open && !compact;
  const expandedRef = useRef(expanded);
  expandedRef.current = expanded;
  const syncLoopRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    syncLoopRef.current?.();
  }, [expanded]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const maxDpr = window.innerWidth < 768 ? 1.35 : 2;
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    const cssW = 152;
    const cssH = 142;
    canvas.width = cssW * dpr;
    canvas.height = cssH * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const smooth = {
      closure: stateRef.current.foldClosure / 100,
      thickness: stateRef.current.foldThickness / 100,
      pressure: (stateRef.current.subglotticPressure - 2) / 22,
      pitchNorm: (stateRef.current.pitchHz - 70) / 380,
      falseFolds: stateRef.current.falseFolds / 100,
      breathiness: stateRef.current.breathiness,
      twang: stateRef.current.twang / 100,
      openMix: stateRef.current.glottis === 'open' ? 1 : 0,
      vibMix: stateRef.current.glottis === 'vibrating' ? 1 : 0,
    };

    let rafId = 0;
    let inView = true;
    let disposed = false;
    const start = performance.now();
    let prev = start;
    const fps = window.matchMedia('(pointer: coarse)').matches ? mobileBudget().pip : 0;
    const frameDue = createFrameLimiter();

    const draw = () => {
      if (disposed || !expandedRef.current || !inView || document.hidden) {
        rafId = 0;
        return;
      }
      rafId = requestAnimationFrame(draw);
      const now = performance.now();
      if (!frameDue(now, fps)) return;
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      const t = (now - start) / 1000;
      const s = stateRef.current;

      // Smooth damped interpolation for fluid slider & mode transitions
      const k = 1 - Math.exp(-dt * 12);
      const targetOpen = s.glottis === 'open' ? 1 : 0;
      const targetVib = s.glottis === 'vibrating' ? 1 : 0;

      smooth.openMix += (targetOpen - smooth.openMix) * k;
      smooth.vibMix += (targetVib - smooth.vibMix) * k;
      smooth.closure += ((targetOpen ? 0.08 : s.foldClosure / 100) - smooth.closure) * k;
      smooth.thickness += (s.foldThickness / 100 - smooth.thickness) * k;
      smooth.pressure += ((s.subglotticPressure - 2) / 22 - smooth.pressure) * k;
      smooth.pitchNorm += (Math.max(0, Math.min(1, (s.pitchHz - 70) / 380)) - smooth.pitchNorm) * k;
      smooth.falseFolds += (s.falseFolds / 100 - smooth.falseFolds) * k;
      smooth.breathiness += (s.breathiness - smooth.breathiness) * k;
      smooth.twang += (s.twang / 100 - smooth.twang) * k;

      ctx.clearRect(0, 0, cssW, cssH);

      const cx = cssW / 2;
      const topY = 18;
      const botY = 116;

      // Stroboscopy speed controls visible mucosal wave frequency (never changes audio)
      const stroboMult =
        s.stroboRate === 'slow' ? 1.0 : s.stroboRate === 'fast' ? 2.6 : 6.0;
      const stroboFreq = (1.35 + smooth.pitchNorm * 3.1) * stroboMult;
      const phase = t * Math.PI * 2 * stroboFreq;

      // Subglottic pressure & low closure drive mucosal excursion; vibrating phase allows real closure touch at high closure
      const waveRaw = Math.sin(phase);
      const openPhaseFactor = Math.max(0, waveRaw + (1 - smooth.closure) * 0.45);
      const vibAmp =
        smooth.vibMix *
        (0.14 + smooth.pressure * 0.86) *
        (s.soundOn ? 1.15 : 0.72) *
        (1.08 - smooth.closure * 0.48);
      const waveOffset = openPhaseFactor * vibAmp * 8.2;
      const mucosalRipple = smooth.vibMix * Math.cos(phase) * (0.5 + smooth.thickness * 0.9);

      // Base glottal chink: breathiness adds triangular posterior chink between arytenoids
      const breathAbduct = smooth.openMix * (20 + Math.sin(t * 1.45) * 2.2);
      const chinkFromClosure = (1 - smooth.closure) * 14.5 + smooth.breathiness * 6.5;
      const postGap = Math.max(0.4, breathAbduct + chinkFromClosure * (1 - smooth.openMix * 0.5) + waveOffset);
      const antGap = Math.max(
        0.2,
        smooth.openMix * 2.2 + (1 - smooth.closure) * 1.6 + waveOffset * 0.36
      );

      // High pitch elongates folds visibly and slightly thins fold belly
      const foldTop = topY + 12 - smooth.pitchNorm * 8.0;
      const foldBot = botY - 12 + smooth.pitchNorm * 6.5;
      const foldWidth = 6.5 + smooth.thickness * 12.5 - smooth.pitchNorm * 2.2;

      // 1. Subglottic trachea lumen (glows softly with breathiness/airflow/sound)
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(cx, (foldTop + foldBot) * 0.5, 22 + smooth.openMix * 5, 43, 0, 0, Math.PI * 2);
      const lumenGrad = ctx.createRadialGradient(cx, 66, 2, cx, 66, 40);
      const airAlpha = Math.min(0.48, 0.08 + smooth.openMix * 0.28 + smooth.breathiness * 0.22 + (s.soundOn ? 0.14 : 0));
      lumenGrad.addColorStop(0, `rgba(56, 189, 248, ${airAlpha.toFixed(2)})`);
      lumenGrad.addColorStop(1, 'rgba(6, 9, 17, 0.98)');
      ctx.fillStyle = lumenGrad;
      ctx.fill();
      ctx.restore();

      // 2. Outer Thyroid Cartilage horseshoe arch (narrows subtly on high epilaryngeal twang)
      const collarNarrow = smooth.twang * 4.5;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx, topY - 6);
      ctx.bezierCurveTo(cx - (46 - collarNarrow), topY + 6, cx - (52 - collarNarrow), botY - 12, cx - 22, botY + 10);
      ctx.quadraticCurveTo(cx, botY + 20, cx + 22, botY + 10);
      ctx.bezierCurveTo(cx + (52 - collarNarrow), botY - 12, cx + (46 - collarNarrow), topY + 6, cx, topY - 6);
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = 'rgba(244, 174, 184, 0.85)';
      ctx.stroke();
      ctx.restore();

      // 3. Ventricular / False vocal folds (squeeze inward strongly as falseFolds % climbs)
      const falseShift = smooth.falseFolds * 12.5;
      for (const side of [-1, 1] as const) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(cx + side * (4 - falseShift * 0.2), foldTop - 1);
        ctx.bezierCurveTo(
          cx + side * (36 - falseShift * 0.45),
          foldTop + 4,
          cx + side * (38 - falseShift * 0.65),
          foldBot - 14,
          cx + side * (22 - falseShift),
          foldBot - 6
        );
        ctx.bezierCurveTo(
          cx + side * (16 - falseShift),
          foldBot - 22,
          cx + side * (15 - falseShift),
          foldTop + 16,
          cx + side * (4 - falseShift * 0.2),
          foldTop - 1
        );
        ctx.fillStyle = `rgba(229, 126, 152, ${0.58 + smooth.falseFolds * 0.36})`;
        ctx.fill();
        ctx.restore();
      }

      // 4. True Vocal Folds (pearly ivory-pink vocal ligaments with mucosal wave crest)
      for (const side of [-1, 1] as const) {
        const innerPostX = cx + side * postGap;
        const midX = cx + side * Math.max(0.2, antGap * 0.45 + postGap * 0.35 + mucosalRipple * 1.4);
        const outerX = cx + side * (postGap * 0.35 + foldWidth);

        const grad = ctx.createLinearGradient(cx, 0, cx + side * 26, 0);
        grad.addColorStop(0, '#fff7ed');
        grad.addColorStop(0.55, '#fde2d8');
        grad.addColorStop(1, '#eca3b4');

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(cx + side * antGap, foldTop + 4);
        ctx.quadraticCurveTo(midX, (foldTop + foldBot) * 0.52, innerPostX, foldBot - 15);
        ctx.lineTo(outerX + side * 3, foldBot - 9);
        ctx.quadraticCurveTo(
          outerX + side * 4,
          (foldTop + foldBot) * 0.48,
          cx + side * (antGap + foldWidth * 0.62),
          foldTop + 6
        );
        ctx.closePath();
        ctx.fillStyle = grad;
        ctx.fill();

        ctx.strokeStyle =
          smooth.vibMix > 0.3 && waveOffset > 1.2
            ? 'rgba(253, 224, 71, 0.85)'
            : 'rgba(255, 255, 255, 0.48)';
        ctx.lineWidth = 1.25;
        ctx.stroke();
        ctx.restore();
      }

      // 5. Posterior Cricoid plate + Paired Arytenoids
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(cx, botY + 3, 20, 9, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(203, 213, 225, 0.55)';
      ctx.fill();

      for (const side of [-1, 1] as const) {
        const aryX = cx + side * (6.5 + (1 - smooth.closure) * 12.5 + smooth.openMix * 8 + smooth.breathiness * 4.5);
        const aryY = botY - 5;

        ctx.beginPath();
        ctx.moveTo(aryX, aryY);
        ctx.lineTo(cx + side * (postGap + 1.5), foldBot - 14);
        ctx.lineWidth = 4.6;
        ctx.lineCap = 'round';
        ctx.strokeStyle = 'rgba(244, 174, 184, 0.92)';
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(aryX, aryY + 4, 10, 0, Math.PI * 2);
        const aryGrad = ctx.createRadialGradient(aryX - 2, aryY + 2, 1, aryX, aryY + 4, 10.5);
        aryGrad.addColorStop(0, '#fbcfe8');
        aryGrad.addColorStop(1, '#d4748c');
        ctx.fillStyle = aryGrad;
        ctx.fill();
      }
      ctx.restore();
    };

    const syncLoop = () => {
      if (disposed) return;
      if (expandedRef.current && inView && !document.hidden) {
        if (!rafId) {
          prev = performance.now();
          draw();
        }
      } else if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };
    syncLoopRef.current = syncLoop;

    const io = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        syncLoop();
      },
      { rootMargin: '80px' }
    );
    io.observe(canvas);
    document.addEventListener('visibilitychange', syncLoop);

    draw();
    return () => {
      disposed = true;
      syncLoopRef.current = null;
      io.disconnect();
      document.removeEventListener('visibilitychange', syncLoop);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      className={`pointer-events-auto overflow-hidden rounded-2xl border border-white/15 bg-[#221412]/96 shadow-2xl transition-[width] duration-300 ease-out lg:backdrop-blur-md ${
        expanded ? 'w-[122px] sm:w-[156px]' : 'w-auto'
      }`}
    >
      <div className="flex items-center justify-between gap-1.5 lg:px-2.5 lg:py-1.5">
        <button
          type="button"
          data-folds-toggle
          onClick={() => { onToggle(); setOpen(!expanded); }}
          aria-expanded={expanded}
          title={expanded ? 'Свернуть окно связок' : 'Развернуть вид связок сверху'}
          className="inline-flex flex-1 items-center gap-1.5 max-lg:min-h-11 max-lg:px-1.5 text-left text-[11px] font-semibold tracking-tight text-white transition-colors hover:text-[#e8c498] cursor-pointer"
        >
          <span
            className={`h-2 w-2 shrink-0 rounded-full ${
              state.glottis === 'vibrating'
                ? 'bg-emerald-400 shadow-[0_0_6px_#34d399]'
                : state.glottis === 'open'
                  ? 'bg-sky-400'
                  : 'bg-zinc-500'
            }`}
          />
          <span className="whitespace-nowrap">Связки сверху</span>
          <ChevronDown
            className={`ml-auto h-3.5 w-3.5 shrink-0 text-[#e8c498] transition-transform duration-300 ${
              expanded ? 'rotate-180' : 'rotate-0'
            }`}
          />
        </button>
      </div>

      <div
        aria-hidden={!expanded}
        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
          expanded ? 'grid-rows-[1fr] opacity-100' : 'pointer-events-none grid-rows-[0fr] opacity-0'
        }`}
      >
        <div className="min-h-0 overflow-hidden">
          <button
            type="button"
            tabIndex={expanded ? 0 : -1}
            onClick={onFocusTopView}
            aria-label="Приблизить 3D-камеру на связки сверху"
            title="Нажмите на связки, чтобы приблизить вид сверху в 3D"
            className="group block w-full px-2 pb-2 pt-0.5 text-center transition-colors hover:bg-white/[0.04] cursor-pointer"
          >
            <div className="flex justify-center">
              <canvas
                ref={canvasRef}
                className="h-[82px] w-[90px] transition-transform duration-200 group-hover:scale-[1.03] sm:h-[118px] sm:w-[128px]"
              />
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
