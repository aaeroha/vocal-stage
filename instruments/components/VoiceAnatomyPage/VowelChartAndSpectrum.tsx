import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Info } from 'lucide-react';
import { VOWEL_TARGETS, computeDynamicFormants } from './constants';
import type { VoiceAnatomyState } from './types';

interface FormantSpectrumPlotProps {
  state: VoiceAnatomyState;
}

/**
 * Live Canvas Acoustic Source-Filter Spectrum ("Спектр тракта") shown on all tabs.
 * Features dedicated top headroom so high Twang peaks never clip labels,
 * larger readable typography, full-bandwidth harmonics (70–450 Hz),
 * filled formant gradient, breath noise floor, and an expandable acoustic guide.
 */
export function FormantSpectrumPlot({ state }: FormantSpectrumPlotProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;
  const wakeupRef = useRef<(() => void) | null>(null);

  const [guideOpen, setGuideOpen] = useState(false);

  const formantsDisplay = computeDynamicFormants(state);
  const isOpen = state.glottis === 'open';
  const isClosed = state.glottis === 'closed';

  useEffect(() => {
    wakeupRef.current?.();
  }, [state]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const maxDpr = window.innerWidth < 768 ? 1.35 : 2;
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    let W = 360;
    let H = 104;
    let cachedLineGrad: CanvasGradient | null = null;
    let cachedFillGradNormal: CanvasGradient | null = null;
    let cachedFillGradOpen: CanvasGradient | null = null;

    const rebuildStaticGradients = () => {
      const plotTop = W < 340 ? 30 : 32;
      const baseY = H - 18;
      const lg = ctx.createLinearGradient(0, 0, W, 0);
      lg.addColorStop(0, '#fbbf24');
      lg.addColorStop(0.45, '#fb7185');
      lg.addColorStop(0.75, '#f59e0b');
      lg.addColorStop(1, '#c084fc');
      cachedLineGrad = lg;

      const fgN = ctx.createLinearGradient(0, plotTop, 0, baseY);
      fgN.addColorStop(0, 'rgba(251, 113, 133, 0.26)');
      fgN.addColorStop(1, 'rgba(226, 168, 86, 0.02)');
      cachedFillGradNormal = fgN;

      const fgO = ctx.createLinearGradient(0, plotTop, 0, baseY);
      fgO.addColorStop(0, 'rgba(251, 113, 133, 0.14)');
      fgO.addColorStop(1, 'rgba(226, 168, 86, 0.02)');
      cachedFillGradOpen = fgO;
    };

    const syncCanvasSize = () => {
      const rect = canvas.getBoundingClientRect();
      W = Math.max(240, Math.round(rect.width || 360));
      H = Math.max(88, Math.round(rect.height || 104));
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      rebuildStaticGradients();
    };

    syncCanvasSize();
    const ro = new ResizeObserver(() => {
      syncCanvasSize();
      wakeupRef.current?.();
    });
    ro.observe(canvas);

    const initF = computeDynamicFormants(stateRef.current);
    const smooth = {
      f1: initF.f1,
      f2: initF.f2,
      f3: initF.f3,
      f4: initF.f4,
      fn: initF.fn,
      f0: stateRef.current.pitchHz,
      twang: initF.twangBoost,
      nasal: initF.nasality,
      closure: stateRef.current.foldClosure / 100,
      pressure: (stateRef.current.subglotticPressure - 2) / 22,
      thickness: stateRef.current.foldThickness / 100,
      breath: stateRef.current.breathiness,
      falseFolds: stateRef.current.falseFolds / 100,
      vibMix: stateRef.current.glottis === 'vibrating' ? 1 : 0,
      openMix: stateRef.current.glottis === 'open' ? 1 : 0,
    };

    const maxFreq = 4500;
    const freqToX = (f: number) => (Math.min(maxFreq, Math.max(0, f)) / maxFreq) * W;
    const curveVals = new Float32Array(97);

    let rafId = 0;
    let inView = true;
    let disposed = false;
    let settledFrames = 0;
    const start = performance.now();
    let prev = start;

    const scheduleFrame = () => {
      if (disposed || !inView || document.hidden || rafId) return;
      rafId = requestAnimationFrame(draw);
    };
    wakeupRef.current = () => {
      settledFrames = 0;
      prev = performance.now();
      scheduleFrame();
    };

    const draw = () => {
      rafId = 0;
      if (disposed || !inView || document.hidden) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      const elapsed = (now - start) / 1000;
      const st = stateRef.current;
      const targetF = computeDynamicFormants(st);

      const k = 1 - Math.exp(-dt * 12);
      const tVib = st.glottis === 'vibrating' ? 1 : 0;
      const tOpen = st.glottis === 'open' ? 1 : 0;
      const tClosure = st.foldClosure / 100;
      const tPressure = (st.subglotticPressure - 2) / 22;
      const tThickness = st.foldThickness / 100;
      const tFalse = st.falseFolds / 100;

      const dMax = Math.max(
        Math.abs(targetF.f1 - smooth.f1) * 0.01,
        Math.abs(targetF.f2 - smooth.f2) * 0.01,
        Math.abs(targetF.f3 - smooth.f3) * 0.01,
        Math.abs(st.pitchHz - smooth.f0) * 0.01,
        Math.abs(targetF.twangBoost - smooth.twang),
        Math.abs(targetF.nasality - smooth.nasal),
        Math.abs(tClosure - smooth.closure),
        Math.abs(tPressure - smooth.pressure),
        Math.abs(tThickness - smooth.thickness),
        Math.abs(st.breathiness - smooth.breath),
        Math.abs(tFalse - smooth.falseFolds),
        Math.abs(tVib - smooth.vibMix),
        Math.abs(tOpen - smooth.openMix)
      );

      smooth.f1 += (targetF.f1 - smooth.f1) * k;
      smooth.f2 += (targetF.f2 - smooth.f2) * k;
      smooth.f3 += (targetF.f3 - smooth.f3) * k;
      smooth.f4 += (targetF.f4 - smooth.f4) * k;
      smooth.fn += (targetF.fn - smooth.fn) * k;
      smooth.f0 += (st.pitchHz - smooth.f0) * k;
      smooth.twang += (targetF.twangBoost - smooth.twang) * k;
      smooth.nasal += (targetF.nasality - smooth.nasal) * k;
      smooth.closure += (tClosure - smooth.closure) * k;
      smooth.pressure += (tPressure - smooth.pressure) * k;
      smooth.thickness += (tThickness - smooth.thickness) * k;
      smooth.breath += (st.breathiness - smooth.breath) * k;
      smooth.falseFolds += (tFalse - smooth.falseFolds) * k;
      smooth.vibMix += (tVib - smooth.vibMix) * k;
      smooth.openMix += (tOpen - smooth.openMix) * k;

      ctx.clearRect(0, 0, W, H);

      const isCompact = W < 340;
      const plotTop = isCompact ? 30 : 32;
      const baseY = H - 18;
      const usableH = Math.max(36, baseY - plotTop);

      // Subtle vertical gridlines every 0.5 kHz
      for (let fGrid = 500; fGrid <= 4000; fGrid += 500) {
        const gx = freqToX(fGrid);
        const isMajor = fGrid % 1000 === 0;
        ctx.beginPath();
        ctx.moveTo(gx, plotTop - 2);
        ctx.lineTo(gx, baseY);
        ctx.strokeStyle = isMajor ? 'rgba(148,163,184,0.13)' : 'rgba(148,163,184,0.05)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Horizontal reference lines
      for (const frac of [0.35, 0.7]) {
        const yLine = baseY - frac * usableH;
        ctx.beginPath();
        ctx.moveTo(0, yLine);
        ctx.lineTo(W, yLine);
        ctx.strokeStyle = 'rgba(255,255,255,0.055)';
        ctx.stroke();
      }

      // Baseline
      ctx.beginPath();
      ctx.moveTo(0, baseY);
      ctx.lineTo(W, baseY);
      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.stroke();

      // Singer's Formant highlight band (2.2–3.4 kHz)
      const twX1 = freqToX(2200);
      const twX2 = freqToX(3400);
      const zoneGrad = ctx.createLinearGradient(0, 16, 0, baseY);
      zoneGrad.addColorStop(0, `rgba(226, 168, 86, ${(0.14 + smooth.twang * 0.16).toFixed(2)})`);
      zoneGrad.addColorStop(1, `rgba(226, 168, 86, ${(0.03 + smooth.twang * 0.08).toFixed(2)})`);
      ctx.fillStyle = zoneGrad;
      ctx.fillRect(twX1, 16, twX2 - twX1, baseY - 16);
      ctx.strokeStyle = 'rgba(226, 168, 86, 0.28)';
      ctx.beginPath();
      ctx.moveTo(twX1, 16);
      ctx.lineTo(twX1, baseY);
      ctx.moveTo(twX2, 16);
      ctx.lineTo(twX2, baseY);
      ctx.stroke();

      ctx.font = `600 ${isCompact ? 8.5 : 9.5}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(253, 224, 71, 0.92)';
      const bandLabel = W < 360 ? '2.2–3.4 кГц' : 'звонкость 2.2–3.4 кГц';
      ctx.fillText(bandLabel, (twX1 + twX2) * 0.5, 25);

      // Soft-clipped acoustic vocal tract transfer function (reacts to closure slope + formant tuning)
      const falseDamp = 1 - Math.max(0, smooth.falseFolds - 0.5) * 0.52;
      const pressureGain = 0.72 + smooth.pressure * 0.34;
      const oralGain = 1 - smooth.nasal * 0.22;
      const closureHighGain = 0.42 + smooth.closure * 0.78;
      const closureSlopeCutoff = Math.max(380, 720 + smooth.closure * 4200 - smooth.breath * 550);
      const twangPeak = (0.28 + smooth.twang * 0.76) * falseDamp * closureHighGain;
      const bwScale = 1 + Math.max(0, smooth.falseFolds - 0.55) * 0.34;

      const evalTransfer = (f: number) => {
        const tilt = Math.exp(-Math.max(0, f - 450) / closureSlopeCutoff);
        const p1 = Math.exp(-Math.pow((f - smooth.f1) / (175 * bwScale), 2)) * (0.76 + smooth.closure * 0.16) * oralGain;
        const p2 = Math.exp(-Math.pow((f - smooth.f2) / (230 * bwScale), 2)) * (0.52 + smooth.closure * 0.34) * oralGain;
        const p3 = Math.exp(-Math.pow((f - smooth.f3) / (245 * bwScale), 2)) * twangPeak;
        const p4 = Math.exp(-Math.pow((f - smooth.f4) / (285 * bwScale), 2)) * (0.16 + smooth.twang * 0.44) * closureHighGain;
        const pn =
          smooth.nasal > 0.08
            ? Math.exp(-Math.pow((f - smooth.fn) / 140, 2)) * (smooth.nasal * 0.52)
            : 0;
        const chestLift = smooth.thickness > 0.5 ? (smooth.thickness - 0.5) * 0.16 * Math.exp(-f / 900) : 0;
        const combined =
          1 - (1 - Math.min(0.94, p1)) * (1 - Math.min(0.94, p2)) * (1 - Math.min(0.93, p3 + p4 * 0.6)) * (1 - pn);
        const tiltEnvelope = 0.32 + 0.68 * tilt;
        const raw = (0.06 + combined * 0.9 * tiltEnvelope + chestLift) * pressureGain;
        return Math.min(0.96, raw / (1 + 0.18 * raw));
      };

      const vibCents = st.soundOn && st.vibratoDepth > 0 ? Math.sin(elapsed * 34) * (st.vibratoDepth / 1200) * 0.25 : 0;
      const f0Live = Math.max(68, smooth.f0 * (1 + vibCents));

      // 1. Subtle Turbulent Air / Breathiness Noise Floor
      const noiseLevel = Math.max(smooth.openMix * 0.55, smooth.breath * 0.46);
      if (noiseLevel > 0.04) {
        ctx.save();
        ctx.beginPath();
        for (let i = 0; i <= 72; i++) {
          const f = (i / 72) * maxFreq;
          const jitter = Math.sin(elapsed * 13 + i * 1.8) * 0.024 * noiseLevel;
          const breathShape = Math.exp(-Math.pow((f - 1850) / 1450, 2));
          const val = Math.max(0.03, Math.min(0.88, (evalTransfer(f) * 0.34 + breathShape * 0.48) * noiseLevel + jitter));
          const x = (i / 72) * W;
          const y = baseY - val * usableH;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = 'rgba(45, 212, 191, 0.72)';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.restore();
      }

      // 2. Vertical Harmonics (k * f0) across full 0–4.45 kHz range
      if (smooth.vibMix > 0.02) {
        const octSlope = 1.35 - smooth.closure * 1.1 + smooth.breath * 0.42;
        const clarity = smooth.vibMix * (0.42 + 0.58 * (1 - smooth.breath * 0.45));
        const numBars = Math.min(120, Math.floor(4440 / f0Live));
        const barSpacing = W / Math.max(12, numBars);
        const barW = Math.max(1.2, Math.min(2.6, barSpacing * 0.42));
        ctx.lineCap = 'round';
        ctx.lineWidth = barW;

        for (let kIdx = 1; kIdx <= numBars; kIdx++) {
          const f = kIdx * f0Live;
          const x = freqToX(f);
          const octavesAbove120 = Math.max(0, Math.log2(Math.max(120, f) / 120));
          const sourceRoll = Math.pow(2, -octavesAbove120 * Math.max(0.12, octSlope * 0.55));
          const chestBoost = kIdx === 1 && smooth.thickness > 0.65 ? 1 + (smooth.thickness - 0.65) * 0.32 : 1;
          const env = evalTransfer(f);
          const linAmp = env * (0.22 + 0.78 * sourceRoll) * clarity * chestBoost;
          const amp = Math.min(0.95, Math.pow(Math.max(0, linAmp), 0.78));
          const hPx = Math.max(2, amp * usableH);

          const inTwangBand = f >= 2150 && f <= 3450;
          const energyBlend = Math.max(0, Math.min(1, (env - 0.25) / 0.55));
          ctx.strokeStyle = inTwangBand
            ? `rgba(251, 191, 36, ${(0.38 + energyBlend * 0.56).toFixed(2)})`
            : energyBlend > 0.48
              ? `rgba(244, 162, 97, ${(0.45 + energyBlend * 0.45).toFixed(2)})`
              : `rgba(125, 165, 224, ${(0.34 + env * 0.48).toFixed(2)})`;

          ctx.beginPath();
          ctx.moveTo(x, baseY);
          ctx.lineTo(x, baseY - hPx);
          ctx.stroke();
        }
      }

      // 3. Vocal Tract Formant Transfer Envelope (single eval pass reused for fill + stroke)
      ctx.beginPath();
      ctx.moveTo(0, baseY);
      for (let i = 0; i <= 96; i++) {
        const f = (i / 96) * maxFreq;
        const val = evalTransfer(f);
        curveVals[i] = val;
        const x = (i / 96) * W;
        const y = baseY - val * usableH;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(W, baseY);
      ctx.closePath();
      ctx.fillStyle =
        (smooth.openMix > 0.5 ? cachedFillGradOpen : cachedFillGradNormal) ??
        'rgba(251, 113, 133, 0.2)';
      ctx.fill();

      ctx.beginPath();
      for (let i = 0; i <= 96; i++) {
        const x = (i / 96) * W;
        const y = baseY - curveVals[i] * usableH;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle =
        smooth.openMix > 0.5
          ? 'rgba(251, 113, 133, 0.42)'
          : (cachedLineGrad ?? '#fbbf24');
      ctx.lineWidth = 2.1;
      ctx.stroke();

      // 4. Formant top markers in dedicated top gutter (larger readable font)
      const markers = [
        { label: 'F1', x: freqToX(smooth.f1), col: '#fbbf24' },
        { label: 'F2', x: freqToX(smooth.f2), col: '#60a5fa' },
        { label: 'F3', x: freqToX(smooth.f3), col: '#c084fc' },
        { label: 'F4', x: freqToX(smooth.f4), col: '#f472b6' },
      ];
      if (smooth.nasal > 0.28) {
        markers.push({ label: 'Fn', x: freqToX(smooth.fn) - 10, col: '#d8b4fe' });
      }
      ctx.font = '700 10.5px system-ui, sans-serif';
      for (const m of markers) {
        const mx = Math.min(W - 12, Math.max(12, m.x));
        ctx.fillStyle = m.col;
        ctx.fillText(m.label, mx, 11.5);
      }

      // Larger Frequency axis labels
      ctx.font = `600 ${isCompact ? 9.5 : 10}px system-ui, sans-serif`;
      ctx.fillStyle = '#a1a1aa';
      for (const khz of [1, 2, 3, 4]) {
        ctx.fillText(`${khz} кГц`, freqToX(khz * 1000), H - 3);
      }

      const needsContinuousAnim =
        dMax > 0.002 ||
        (noiseLevel > 0.04 && st.glottis !== 'closed') ||
        (st.soundOn && st.vibratoDepth > 0 && smooth.vibMix > 0.02);
      if (needsContinuousAnim) {
        settledFrames = 0;
        scheduleFrame();
      } else if (settledFrames < 2) {
        settledFrames++;
        scheduleFrame();
      }
    };

    const onVisChange = () => {
      if (inView && !document.hidden) wakeupRef.current?.();
      else if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        if (inView && !document.hidden) wakeupRef.current?.();
        else if (!inView && rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      },
      { rootMargin: '80px' }
    );
    io.observe(canvas);
    document.addEventListener('visibilitychange', onVisChange);

    draw();
    return () => {
      disposed = true;
      wakeupRef.current = null;
      io.disconnect();
      document.removeEventListener('visibilitychange', onVisChange);
      if (rafId) cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  const liveSummary = isOpen
    ? 'Свободный выдох (связки разведены): голосовые гармоники выключены, виден мягкий поток воздуха.'
    : isClosed
      ? 'Связки сомкнуты: воздушный поток и колебания перекрыты.'
      : state.twang >= 50
        ? `Активный твэнг (${state.twang}%) поднимает энергию в певческой зоне 2.2–3.4 кГц.`
        : state.breathiness >= 0.3
          ? `Утечка воздуха (${Math.round(state.breathiness * 100)}%) добавляет бирюзовую шумовую волну и смягчает верх.`
          : state.velumLowered >= 0.28
            ? `Опущено мягкое нёбо: подключён носовой резонанс Fn около ${formantsDisplay.fn} Гц.`
            : 'Сбалансированный спектр: столбики отражают шаг основного тона f₀ и плотность смыкания.';

  return (
    <div className="rounded-xl border border-white/10 bg-[#140909] p-2.5">
      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[11px] font-semibold sm:text-xs">
        <span className="uppercase tracking-wider text-zinc-300">Спектр тракта</span>
        <span className="font-mono text-[11px] text-sky-300 sm:text-xs">
          {isOpen
            ? 'дыхательный шум · без f₀'
            : isClosed
              ? 'пауза · связки сомкнуты'
              : `F1 ${formantsDisplay.f1} · F2 ${formantsDisplay.f2} · F3 ${formantsDisplay.f3} Гц`}
        </span>
      </div>
      <canvas ref={canvasRef} className="block h-[108px] w-full rounded bg-[#110706] sm:h-[96px]" />

      <button
        type="button"
        onClick={() => setGuideOpen((v) => !v)}
        aria-expanded={guideOpen}
        className="mt-2 flex w-full items-center justify-between rounded-lg border border-white/8 bg-white/[0.03] px-2.5 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-[#e8c498]/40 hover:text-white cursor-pointer"
      >
        <span className="inline-flex items-center gap-1.5">
          <Info className="h-3.5 w-3.5 text-[#e8c498]" />
          <span>Что показывает график сейчас?</span>
        </span>
        <ChevronDown
          className={`h-4 w-4 text-zinc-400 transition-transform ${guideOpen ? 'rotate-180 text-[#e8c498]' : ''}`}
        />
      </button>

      {guideOpen && (
        <div className="mt-2 space-y-2 rounded-lg border border-white/10 bg-[#1d100f] p-2.5 text-xs leading-relaxed text-zinc-200">
          <p className="font-semibold text-amber-200">{liveSummary}</p>
          <ul className="space-y-1.5 text-[11.5px] leading-relaxed text-zinc-300">
            <li>
              <span className="font-semibold text-rose-300">Линия F1–F4</span> — форма ротоглотки:
              челюсть двигает <span className="text-amber-300">F1</span>, язык вперёд/назад двигает{' '}
              <span className="text-sky-300">F2</span>, а <span className="text-purple-300">F3/F4</span> дают
              звонкость в зоне 2.2–3.4 кГц.
            </li>
            <li>
              <span className="font-semibold text-amber-300">Вертикальные столбики</span> — гармоники
              голоса: выше нота → шире шаг между ними; плотнее смыкание → ярче высокие обертоны справа.
            </li>
            <li>
              <span className="font-semibold text-teal-300">Бирюзовый пунктир</span> — турбулентный
              шум выдоха (появляется при придыхании и в режиме «Дыхание»).
            </li>
          </ul>
        </div>
      )}
    </div>
  );
}

interface VowelChartPadProps {
  state: VoiceAnatomyState;
  onDragFormants: (f1: number, f2: number) => void;
  onSelectVowel: (vowelId: string) => void;
}

const F1_MIN = 225;
const F1_MAX = 840;
const F2_MIN = 590;
const F2_MAX = 2440;

interface Pt2D {
  x: number;
  y: number;
}

/** Clamps any 2D point strictly inside or onto the boundary of a polygon. */
function clampPointToPolygon(px: number, py: number, poly: Pt2D[]): Pt2D {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x;
    const yi = poly[i].y;
    const xj = poly[j].x;
    const yj = poly[j].y;
    const intersect = yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  if (inside) return { x: px, y: py };

  let bestX = poly[0].x;
  let bestY = poly[0].y;
  let bestD2 = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const ax = poly[j].x;
    const ay = poly[j].y;
    const bx = poly[i].x;
    const by = poly[i].y;
    const dx = bx - ax;
    const dy = by - ay;
    const len2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
    const cx = ax + t * dx;
    const cy = ay + t * dy;
    const d2 = (px - cx) * (px - cx) + (py - cy) * (py - cy);
    if (d2 < bestD2) {
      bestD2 = d2;
      bestX = cx;
      bestY = cy;
    }
  }
  return { x: bestX, y: bestY };
}

export function VowelChartAndSpectrum({
  state,
  onDragFormants,
  onSelectVowel,
}: VowelChartPadProps) {
  const padRef = useRef<SVGSVGElement | null>(null);
  const draggingRef = useRef(false);
  const [isDragging, setIsDragging] = useState(false);
  const dyn = computeDynamicFormants(state);

  const toX = (valF2: number) => ((F2_MAX - valF2) / (F2_MAX - F2_MIN)) * 224 + 28;
  const toY = (valF1: number) => ((valF1 - F1_MIN) / (F1_MAX - F1_MIN)) * 124 + 22;

  const pI = { x: toX(2260), y: toY(280) };
  const pE = { x: toX(2040), y: toY(390) };
  const pEh = { x: toX(1820), y: toY(550) };
  const pA = { x: toX(1250), y: toY(750) };
  const pAw = { x: toX(920), y: toY(580) };
  const pO = { x: toX(810), y: toY(430) };
  const pU = { x: toX(670), y: toY(295) };
  const hullPoly: Pt2D[] = [pI, pU, pO, pAw, pA, pEh, pE];

  const shieldPath = `M ${pI.x} ${pI.y} L ${pU.x} ${pU.y} L ${pO.x} ${pO.y} L ${pAw.x} ${pAw.y} L ${pA.x} ${pA.y} L ${pEh.x} ${pEh.y} L ${pE.x} ${pE.y} Z`;

  const updateFromClient = (clientX: number, clientY: number) => {
    const svg = padRef.current;
    if (!svg) return;
    const ctm = svg.getScreenCTM();
    let rawX: number;
    let rawY: number;
    if (ctm) {
      const pt = svg.createSVGPoint();
      pt.x = clientX;
      pt.y = clientY;
      const svgPt = pt.matrixTransform(ctm.inverse());
      rawX = svgPt.x;
      rawY = svgPt.y;
    } else {
      const rect = svg.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      rawX = ((clientX - rect.left) / rect.width) * 280;
      rawY = ((clientY - rect.top) / rect.height) * 168;
    }

    const clamped = clampPointToPolygon(rawX, rawY, hullPoly);
    const nextF2 = Math.round(
      Math.max(F2_MIN, Math.min(F2_MAX, F2_MAX - ((clamped.x - 28) / 224) * (F2_MAX - F2_MIN)))
    );
    const nextF1 = Math.round(
      Math.max(F1_MIN, Math.min(F1_MAX, F1_MIN + ((clamped.y - 22) / 124) * (F1_MAX - F1_MIN)))
    );
    onDragFormants(nextF1, nextF2);
  };

  const clampedRaw = clampPointToPolygon(toX(state.vowelF2), toY(state.vowelF1), hullPoly);
  const curX = clampedRaw.x;
  const curY = clampedRaw.y;

  return (
    <div className="rounded-xl border border-white/12 bg-gradient-to-b from-[#221412] to-[#140909] p-2 sm:p-2.5 shadow-inner">
      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1 text-[11px] sm:text-xs">
        <span className="font-semibold text-zinc-200">Пространство гласных · перетащите</span>
        <span className="rounded-md bg-amber-500/20 px-1.5 py-0.5 font-mono text-[10.5px] sm:text-[11px] font-semibold text-amber-300">
          F1 {dyn.f1} · F2 {dyn.f2} Гц
        </span>
      </div>

      <svg
        ref={padRef}
        viewBox="0 0 280 168"
        onPointerDown={(e) => {
          draggingRef.current = true;
          setIsDragging(true);
          e.currentTarget.setPointerCapture(e.pointerId);
          updateFromClient(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (draggingRef.current) updateFromClient(e.clientX, e.clientY);
        }}
        onPointerUp={() => {
          draggingRef.current = false;
          setIsDragging(false);
        }}
        className="mx-auto aspect-[5/3] max-h-[155px] sm:max-h-[195px] w-full cursor-crosshair touch-none select-none rounded-xl border border-white/10 bg-[#110706]"
      >
        <defs>
          <radialGradient id="vowelFieldGrad" cx="35%" cy="35%" r="72%">
            <stop offset="0%" stopColor="rgba(56, 189, 248, 0.18)" />
            <stop offset="52%" stopColor="rgba(226, 168, 86, 0.14)" />
            <stop offset="100%" stopColor="rgba(168, 85, 247, 0.1)" />
          </radialGradient>
          <radialGradient id="puckGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgba(251, 191, 36, 0.68)" />
            <stop offset="100%" stopColor="rgba(251, 191, 36, 0)" />
          </radialGradient>
        </defs>

        {/* Subtle acoustic radar rings */}
        <circle
          cx={toX(1480)}
          cy={toY(500)}
          r="66"
          fill="none"
          stroke="rgba(148, 163, 184, 0.08)"
          strokeDasharray="2 4"
        />
        <circle
          cx={toX(1480)}
          cy={toY(500)}
          r="36"
          fill="none"
          stroke="rgba(226, 168, 86, 0.09)"
          strokeDasharray="2 3"
        />

        {/* Crisp rounded acoustic vowel-space shield (exact clamping boundary!) */}
        <path
          d={shieldPath}
          fill="url(#vowelFieldGrad)"
          stroke="rgba(226, 168, 86, 0.42)"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />

        {/* Active hairline crosshair guides */}
        <line
          x1={curX}
          y1={12}
          x2={curX}
          y2={156}
          stroke="rgba(226, 168, 86, 0.22)"
          strokeDasharray="3 3"
        />
        <line
          x1={14}
          y1={curY}
          x2={266}
          y2={curY}
          stroke="rgba(56, 189, 248, 0.22)"
          strokeDasharray="3 3"
        />

        {/* Circular vowel badges cleanly distributed within diagram bounds */}
        {VOWEL_TARGETS.map((v) => {
          const vx = toX(v.f2);
          const vy = toY(v.f1);
          const active = v.id === state.activeVowelId;
          return (
            <g
              key={v.id}
              onClick={(e) => {
                e.stopPropagation();
                onSelectVowel(v.id);
              }}
              className="cursor-pointer"
            >
              {active && <circle cx={vx} cy={vy} r="15" fill="rgba(226,168,86,0.22)" />}
              <circle
                cx={vx}
                cy={vy}
                r={active ? 11.5 : 9.5}
                fill={active ? '#e8c498' : '#162033'}
                stroke={active ? '#FEF3C7' : 'rgba(148,163,184,0.55)'}
                strokeWidth={active ? '1.8' : '1.1'}
              />
              <text
                x={vx}
                y={vy + 0.5}
                textAnchor="middle"
                dominantBaseline="central"
                fill={active ? '#160b0a' : '#E2E8F0'}
                fontSize={active ? '10.5' : '9.5'}
                fontWeight="700"
              >
                {v.shortLabel}
              </text>
            </g>
          );
        })}

        {/* Magnetic Draggable Puck locked 1:1 under cursor inside polygon */}
        <circle cx={curX} cy={curY} r={isDragging ? 18 : 14} fill="url(#puckGlow)" />
        <circle
          cx={curX}
          cy={curY}
          r={isDragging ? 9 : 7.5}
          fill="none"
          stroke="#FDE68A"
          strokeWidth="1.5"
          strokeDasharray="2.5 2"
        />
        <circle cx={curX} cy={curY} r="4.2" fill="#e8c498" stroke="#160b0a" strokeWidth="1" />
      </svg>
    </div>
  );
}
