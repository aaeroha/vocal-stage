import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Activity,
  BarChart3,
  Check,
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Eye,
  HelpCircle,
  Layers,
  Maximize2,
  Minimize2,
  Play,
  RotateCcw,
  Scissors,
  SlidersHorizontal,
  Square,
  X,
} from 'lucide-react';
import { AcousticSynth } from './AcousticSynth';
import { AnatomyCanvas3D } from './AnatomyCanvas3D';
import {
  ANATOMY_GROUPS,
  ANATOMY_STRUCTURES,
  CONSONANT_GROUPS,
  CONSONANT_TARGETS,
  INITIAL_VOICE_ANATOMY_STATE,
  LAYER_CONTROLS,
  PEDAGOGY_PRESETS,
  VIEW_MODE_OPTIONS,
  VOWEL_TARGETS,
  computeAnatomyMetrics,
  computeDynamicFormants,
  mapFormantsToArticulation,
} from './constants';
import { textToRussianPhonemeFrames } from './russianPhonetics';
import type {
  AnatomyLayerKey,
  CameraFocus,
  ConsonantTarget,
  GlottisState,
  SpeakTempo,
  StroboRate,
  StudioTab,
  VoiceAnatomyState,
  VoiceType,
} from './types';
import { VoiceFoldsPiP } from './VoiceFoldsPiP';
import { VoiceVolumeButton } from './VoiceVolumeButton';
import { useScrollLock } from '../../hooks/useScrollLock';
import { TouchSafeRange } from './TouchSafeRange';
import { FormantSpectrumPlot, VowelChartAndSpectrum } from './VowelChartAndSpectrum';

interface VoiceAnatomyPageProps {
  isDarkTheme: boolean;
  embeddedInHub?: boolean;
}

const CAMERA_OPTIONS: { id: CameraFocus; label: string }[] = [
  { id: 'general', label: 'Общий' },
  { id: 'larynx', label: 'Гортань' },
  { id: 'profile', label: 'Профиль' },
  { id: 'top', label: 'Сверху' },
];

const STUDIO_TABS: { id: StudioTab; label: string; mobileOnly?: boolean }[] = [
  { id: 'modes', label: 'Режимы' },
  { id: 'folds', label: 'Связки' },
  { id: 'larynx', label: 'Гортань' },
  { id: 'mouth', label: 'Гласные' },
  { id: 'speech', label: 'Речь' },
  { id: 'anatomy', label: 'Анатомия', mobileOnly: true },
  { id: 'layers', label: 'Слои', mobileOnly: true },
];

const VOICE_TYPE_UI_OPTIONS: {
  id: VoiceType;
  label: string;
  hz: number;
  badgeBg: string;
  activeBtn: string;
}[] = [
  {
    id: 'man',
    label: 'Мужчина',
    hz: 110,
    badgeBg: 'from-sky-400 to-blue-500 text-zinc-950',
    activeBtn: 'bg-sky-500 text-zinc-950 font-semibold shadow-sm',
  },
  {
    id: 'woman',
    label: 'Женщина',
    hz: 220,
    badgeBg: 'from-pink-400 to-rose-500 text-white',
    activeBtn: 'bg-pink-500 text-white font-semibold shadow-sm',
  },
  {
    id: 'child',
    label: 'Ребёнок',
    hz: 294,
    badgeBg: 'from-emerald-400 to-teal-500 text-zinc-950',
    activeBtn: 'bg-emerald-400 text-zinc-950 font-semibold shadow-sm',
  },
];

function VoiceGenderIcon({ voiceType }: { voiceType: VoiceType }) {
  if (voiceType === 'man') {
    return (
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="10" cy="14" r="5" />
        <path d="M19 5l-5.4 5.4M15 5h4v4" />
      </svg>
    );
  }
  if (voiceType === 'woman') {
    return (
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="9" r="5" />
        <path d="M12 14v7M9 18h6" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="10" r="5.5" />
      <circle cx="10" cy="9.5" r="0.7" fill="currentColor" stroke="none" />
      <circle cx="14" cy="9.5" r="0.7" fill="currentColor" stroke="none" />
      <path d="M10 12.2c.6.7 1.3 1 2 1s1.4-.3 2-1" />
      <path d="M12 4.5c0-1 .8-1.8 1.6-2" />
    </svg>
  );
}

type ActiveRightMenu = 'modes' | 'cameras' | 'voiceType' | 'volume' | 'acoustic' | 'spectrum' | null;

export function VoiceAnatomyPage({ isDarkTheme, embeddedInHub = false }: VoiceAnatomyPageProps) {
  const [state, setState] = useState<VoiceAnatomyState>(INITIAL_VOICE_ANATOMY_STATE);
  const [readoutGuideOpen, setReadoutGuideOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [cameraSnapNonce, setCameraSnapNonce] = useState(0);
  const [hoveredStructureId, setHoveredStructureId] = useState<string | null>(null);
  const [pinnedStructureId, setPinnedStructureId] = useState<string | null>(null);
  const [leftPanel, setLeftPanel] = useState<'anatomy' | 'layers' | null>(null);
  const [activeRightMenu, setActiveRightMenu] = useState<ActiveRightMenu>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isDesktopLayout, setIsDesktopLayout] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1024px)').matches : true
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(min-width: 1024px)');
    const syncLayout = () => {
      const desktop = mq.matches;
      setIsDesktopLayout(desktop);
      if (desktop) {
        setState((prev) =>
          prev.activeTab === 'anatomy' || prev.activeTab === 'layers'
            ? { ...prev, activeTab: 'modes' }
            : prev
        );
      }
    };
    syncLayout();
    mq.addEventListener('change', syncLayout);
    return () => mq.removeEventListener('change', syncLayout);
  }, []);

  const [speakText, setSpeakText] = useState('Привет, как звучит твой голос?');
  const [speakTempo, setSpeakTempo] = useState<SpeakTempo>('normal');
  const [activeTokenIdx, setActiveTokenIdx] = useState(-1);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const workspaceRef = useRef<HTMLDivElement | null>(null);
  const leftMenuRef = useRef<HTMLDivElement | null>(null);
  const topRightMenuRef = useRef<HTMLDivElement | null>(null);
  const tabsSliderRef = useRef<HTMLDivElement | null>(null);
  const controlsRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (controlsRef.current) controlsRef.current.scrollTop = 0;
  }, [state.activeTab]);
  const synthRef = useRef<AcousticSynth | null>(null);
  const consTimerRef = useRef<number | null>(null);
  const calloutElRef = useRef<HTMLDivElement | null>(null);
  const chipRefs = useRef<Partial<Record<string, HTMLButtonElement | null>>>({});

  const [tabsScrollHint, setTabsScrollHint] = useState<{ left: boolean; right: boolean }>({
    left: false,
    right: true,
  });

  const updateTabsScrollHint = useCallback(() => {
    const el = tabsSliderRef.current;
    if (!el) return;
    setTabsScrollHint({
      left: el.scrollLeft > 8,
      right: el.scrollLeft + el.clientWidth < el.scrollWidth - 8,
    });
  }, []);

  useEffect(() => {
    updateTabsScrollHint();
    const el = tabsSliderRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(updateTabsScrollHint);
    ro.observe(el);
    return () => ro.disconnect();
  }, [updateTabsScrollHint, isDesktopLayout]);

  useEffect(() => {
    if (!activeRightMenu && !leftPanel) return;
    const onOutsidePointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (activeRightMenu && topRightMenuRef.current && !topRightMenuRef.current.contains(target)
          && !(target instanceof Element && target.closest('[data-folds-toggle]'))) {
        setActiveRightMenu(null);
      }
      if (leftPanel && leftMenuRef.current && !leftMenuRef.current.contains(target)) {
        setLeftPanel(null);
      }
    };
    window.addEventListener('pointerdown', onOutsidePointerDown, { capture: true });
    return () => window.removeEventListener('pointerdown', onOutsidePointerDown, { capture: true });
  }, [activeRightMenu, leftPanel]);

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  useScrollLock(guideOpen);

  useEffect(() => {
    if (!guideOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setGuideOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [guideOpen]);

  const handleToggleFullscreen = useCallback(async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await workspaceRef.current?.requestFullscreen?.();
      }
    } catch {
      // Ignore fullscreen denial on restricted browsers
    }
  }, []);

  useEffect(() => {
    const s = new AcousticSynth();
    synthRef.current = s;

    const silenceOnBackground = () => {
      if (consTimerRef.current !== null) {
        window.clearTimeout(consTimerRef.current);
        consTimerRef.current = null;
      }
      s.suspendForBackground();
      setIsSpeaking(false);
      setActiveTokenIdx(-1);
      setState((prev) => (prev.soundOn ? { ...prev, soundOn: false } : prev));
    };
    const onVisibility = () => {
      if (document.hidden) silenceOnBackground();
    };

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', silenceOnBackground);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', silenceOnBackground);
      if (consTimerRef.current !== null) window.clearTimeout(consTimerRef.current);
      s.dispose();
      synthRef.current = null;
    };
  }, []);

  useEffect(() => {
    const s = synthRef.current;
    if (!s) return;
    if (state.soundOn) {
      s.startContinuous(state);
    } else {
      s.stopContinuous();
    }
  }, [state]);

  const visibleStructures = useMemo(
    () =>
      ANATOMY_STRUCTURES.filter((st) =>
        st.visibleLayers
          ? st.visibleLayers.some((lk) => state.layers[lk])
          : state.layers[st.layer]
      ),
    [state.layers]
  );

  const activeStructureId = hoveredStructureId ?? pinnedStructureId;
  const activeStructure = useMemo(
    () => visibleStructures.find((s) => s.id === activeStructureId) ?? null,
    [visibleStructures, activeStructureId]
  );

  const activeVowel = useMemo(
    () => VOWEL_TARGETS.find((v) => v.id === state.activeVowelId) ?? VOWEL_TARGETS[0],
    [state.activeVowelId]
  );

  const activePreset = useMemo(
    () => PEDAGOGY_PRESETS.find((p) => p.id === state.activePresetId) ?? null,
    [state.activePresetId]
  );

  const activeConsonant = useMemo(
    () => CONSONANT_TARGETS.find((c) => c.id === state.activeConsonantId) ?? CONSONANT_TARGETS[0],
    [state.activeConsonantId]
  );

  const phonemeFrames = useMemo(
    () => textToRussianPhonemeFrames(speakText, speakTempo),
    [speakText, speakTempo]
  );

  const metrics = useMemo(() => computeAnatomyMetrics(state), [state]);
  const dynFormants = useMemo(() => computeDynamicFormants(state), [state]);

  const handleCanvasHoverStructure = useCallback((id: string | null) => {
    setHoveredStructureId(id);
  }, []);

  const handleTogglePinStructure = useCallback((id: string | null) => {
    if (!id) {
      setPinnedStructureId(null);
      return;
    }
    setPinnedStructureId((prev) => (prev === id ? null : id));
  }, []);

  const handleSelectLayer = (key: AnatomyLayerKey) => {
    setState((prev) => ({
      ...prev,
      layers: { ...prev.layers, [key]: !prev.layers[key] },
    }));
  };

  const handleSelectPreset = (presetId: string) => {
    const p = PEDAGOGY_PRESETS.find((item) => item.id === presetId);
    if (!p) return;
    setState((prev) => ({
      ...prev,
      ...p.patch,
      activePresetId: p.id,
      cameraFocus: p.id === 'breathing' ? 'general' : prev.cameraFocus,
    }));
  };

  const handleSelectVowel = (vowelId: string) => {
    const v = VOWEL_TARGETS.find((item) => item.id === vowelId);
    if (!v) return;
    setState((prev) => ({
      ...prev,
      activeVowelId: v.id,
      vowelF1: v.f1,
      vowelF2: v.f2,
      vowelF3: v.f3,
      tongueX: v.tongueX,
      tongueY: v.tongueY,
      jawOpen: v.jawOpen,
      lipRound: v.lipRound,
      velumLowered: 0.04,
      consonantPhase: 0,
    }));
  };

  const handleDragFormants = (f1: number, f2: number) => {
    const art = mapFormantsToArticulation(f1, f2);
    setState((prev) => ({
      ...prev,
      vowelF1: f1,
      vowelF2: f2,
      tongueX: art.tongueX,
      tongueY: art.tongueY,
      jawOpen: art.jawOpen,
      lipRound: art.lipRound,
      velumLowered: 0.04,
    }));
  };

  const handleTriggerConsonant = (cons: ConsonantTarget) => {
    if (consTimerRef.current !== null) window.clearTimeout(consTimerRef.current);
    setState((prev) => ({
      ...prev,
      activeConsonantId: cons.id,
      tongueX: cons.tongueX,
      tongueY: cons.tongueY,
      velumLowered: cons.nasal ? 0.94 : 0.04,
      consonantPhase: cons.lipClose > 0 ? 1 : 0.6,
      glottis: cons.voiced ? 'vibrating' : 'open',
    }));

    synthRef.current?.playConsonantSyllable(
      cons,
      activeVowel,
      state.pitchHz,
      state.voiceType,
      state.volume
    );

    consTimerRef.current = window.setTimeout(() => {
      setState((prev) => ({
        ...prev,
        tongueX: activeVowel.tongueX,
        tongueY: activeVowel.tongueY,
        jawOpen: activeVowel.jawOpen,
        lipRound: activeVowel.lipRound,
        velumLowered: 0.04,
        consonantPhase: 0,
        glottis: 'vibrating',
      }));
    }, 185);
  };

  const handleToggleSpeak = () => {
    const s = synthRef.current;
    if (!s) return;
    if (isSpeaking) {
      s.stopSpeechSequence();
      setIsSpeaking(false);
      setActiveTokenIdx(-1);
      return;
    }
    setIsSpeaking(true);
    s.speakSequence(
      phonemeFrames,
      state.pitchHz,
      state.voiceType,
      state.volume,
      speakTempo,
      (idx, frame) => {
        setActiveTokenIdx(idx);
        if (!frame) {
          setIsSpeaking(false);
          setState((prev) => ({
            ...prev,
            consonantPhase: 0,
            velumLowered: 0.04,
            glottis: 'vibrating',
          }));
          return;
        }
        setState((prev) => ({
          ...prev,
          vowelF1: frame.f1,
          vowelF2: frame.f2,
          vowelF3: frame.f3,
          tongueX: frame.tongueX,
          tongueY: frame.tongueY,
          jawOpen: frame.jawOpen,
          lipRound: frame.lipRound,
          velumLowered: frame.velumLowered,
          consonantPhase: frame.closure === 'lips' ? 1 : frame.closure !== 'none' ? 0.55 : 0,
          glottis: frame.voiced ? 'vibrating' : 'open',
        }));
      }
    );
  };

  const vowelShort = activeVowel.symbol.split(' ')[0];

  const renderAnatomyZones = (tabFocusable: boolean, bindChipRef: boolean) => (
    <>
      {pinnedStructureId && (
        <button
          type="button"
          tabIndex={tabFocusable ? 0 : -1}
          onClick={() => setPinnedStructureId(null)}
          className="mb-2 inline-flex w-full shrink-0 items-center justify-center gap-1.5 rounded-lg border border-[#e8c498]/40 bg-[#e8c498]/10 py-1.5 text-[11px] font-semibold text-[#e8c498] hover:bg-[#e8c498]/20 cursor-pointer lg:mb-1.5 lg:py-1"
        >
          <X className="h-3 w-3" />
          <span>Сбросить выбор зоны</span>
        </button>
      )}
      <div className="space-y-2.5">
        {ANATOMY_GROUPS.map((grp) => {
          const items = visibleStructures.filter((st) => st.group === grp.id);
          if (items.length === 0) return null;
          return (
            <div key={grp.id}>
              <div className="mb-1 px-0.5 text-[10.5px] font-bold uppercase tracking-[0.12em] text-zinc-400">
                {grp.title}
              </div>
              <div className="anatomy-zone-grid grid grid-cols-2 gap-1.5">
                {items.map((st) => {
                  const isActive = activeStructureId === st.id;
                  return (
                    <button
                      key={st.id}
                      ref={(el) => {
                        if (bindChipRef) chipRefs.current[st.id] = el;
                      }}
                      type="button"
                      tabIndex={tabFocusable ? 0 : -1}
                      onMouseEnter={() => setHoveredStructureId(st.id)}
                      onMouseLeave={() =>
                        setHoveredStructureId((prev) => (prev === st.id ? null : prev))
                      }
                      onClick={() =>
                        setPinnedStructureId((prev) => (prev === st.id ? null : st.id))
                      }
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-left text-xs font-medium transition-colors cursor-pointer lg:px-2 lg:py-1.5 ${
                        isActive
                          ? 'border-[#e8c498] bg-[#e8c498]/25 text-white shadow-sm'
                          : 'border-white/10 bg-white/[0.04] text-zinc-100 hover:border-white/25 hover:text-white'
                      }`}
                    >
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: st.color }}
                      />
                      <span className="truncate">{st.chipLabel}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );

  const renderLayersList = (tabFocusable: boolean, idPrefix: string) => (
    <div className={idPrefix === 'desktop' ? 'grid grid-cols-2 gap-1.5' : 'space-y-1.5'}>
      {LAYER_CONTROLS.map((lc) => {
        const checked = state.layers[lc.key];
        const inputId = `layer-${idPrefix}-${lc.key}`;
        return (
          <label
            key={lc.key}
            htmlFor={inputId}
            className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-white/8 bg-white/[0.03] px-2.5 py-2 text-xs text-zinc-100 hover:bg-white/[0.08] lg:py-1.5"
          >
            <input
              id={inputId}
              name={inputId}
              type="checkbox"
              tabIndex={tabFocusable ? 0 : -1}
              checked={checked}
              onChange={() => handleSelectLayer(lc.key)}
              className="sr-only"
            />
            <span
              className="flex h-4 w-4 shrink-0 items-center justify-center rounded border-2 transition-colors"
              style={{
                borderColor: lc.dotColor,
                backgroundColor: checked ? lc.dotColor : 'transparent',
              }}
            >
              {checked && <Check className="h-3 w-3 stroke-[3] text-zinc-950" />}
            </span>
            <span className="min-w-0">{lc.label}</span>
          </label>
        );
      })}
    </div>
  );

  const renderStructureCallout = (variant: 'desktop' | 'mobile') => {
    if (!activeStructure) return null;
    const positionClass =
      variant === 'desktop'
        ? 'relative z-10 w-full shrink-0'
        : 'absolute bottom-2.5 left-2.5 right-2.5 z-40 sm:left-3 sm:right-auto sm:w-[330px]';
    return (
      <div
        ref={calloutElRef}
        className={`${positionClass} rounded-2xl border bg-[#1b1010]/[0.97] p-3.5 shadow-[0_14px_45px_rgba(0,0,0,0.85)] lg:backdrop-blur-md ${
          pinnedStructureId ? 'pointer-events-auto' : 'pointer-events-none'
        }`}
        style={{ borderColor: `${activeStructure.color}99` }}
      >
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: activeStructure.color }}
            />
            <span className="text-[14.5px] sm:text-[15px] font-bold leading-snug text-white">
              {activeStructure.label}
            </span>
          </div>
          {pinnedStructureId && (
            <button
              type="button"
              onClick={() => setPinnedStructureId(null)}
              aria-label="Закрыть описание"
              title="Закрыть описание"
              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-zinc-300 transition-colors hover:border-[#e8c498]/60 hover:text-white cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        <p className="mt-1.5 text-[13px] sm:text-[13.5px] leading-relaxed text-zinc-200">
          {activeStructure.description}
        </p>
      </div>
    );
  };

  return (
    <div
      ref={workspaceRef}
      className={`anatomy-workspace flex flex-col bg-[#160b0a] text-zinc-100 ${
        isFullscreen
          ? 'h-dvh w-screen overflow-y-auto overflow-x-hidden [-webkit-overflow-scrolling:touch] lg:overflow-hidden'
          : embeddedInHub
            ? 'lg:h-[calc(100dvh-7.75rem)] lg:overflow-hidden'
            : 'lg:h-[calc(100dvh-4.5rem)] lg:overflow-hidden'
      }`}
    >
      {/* Zero-Scroll 2-Column Main Workspace */}
      <div className="grid grid-cols-1 lg:flex-1 lg:min-h-0 lg:grid-cols-[minmax(0,1fr)_390px] xl:grid-cols-[minmax(0,1fr)_420px]">
        {/* LEFT/CENTER LARGE 3D VIEWPORT */}
        <div
          className={`anatomy-model relative w-full shrink-0 overflow-hidden ${
            isFullscreen
              ? 'h-[clamp(240px,54dvh,500px)] lg:h-full'
              : 'h-[clamp(250px,56dvh,500px)] lg:h-full'
          }`}
        >
          <AnatomyCanvas3D
            state={state}
            cameraSnapNonce={cameraSnapNonce}
            isDarkTheme={isDarkTheme}
            hoveredStructureId={hoveredStructureId}
            pinnedStructureId={pinnedStructureId}
            onHoverStructure={handleCanvasHoverStructure}
            onTogglePinStructure={handleTogglePinStructure}
            calloutElRef={calloutElRef}
            chipRefs={chipRefs}
          />

          {/* Top-Left: Subtle Scene-Matched Help (?) Icon */}
          <div className="pointer-events-auto absolute top-2.5 left-2.5 z-30 sm:top-3 sm:left-3">
            <button
              type="button"
              onClick={() => setGuideOpen(true)}
              aria-label="Подробный гид по 3D-модели голоса"
              title="Подробный гид по 3D-модели"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/15 bg-[#1b1010]/95 text-zinc-200 shadow-xl transition-colors hover:border-[#e8c498]/60 hover:text-[#e8c498] cursor-pointer sm:h-9 sm:w-9 lg:backdrop-blur-md"
            >
              <HelpCircle className="h-4 w-4" />
            </button>
          </div>

          {/* Top-Left (Desktop lg+ only, offset cleanly right of ?): 2 Separate Buttons (Анатомия & Слои) + Downward Dropdown */}
          <div
            ref={leftMenuRef}
            className={`pointer-events-none absolute top-3 left-[54px] bottom-3 hidden items-start lg:flex ${
              activeStructure || leftPanel ? 'z-30' : 'z-20'
            }`}
          >
            <div className="flex h-full w-[350px] flex-col items-start gap-2 xl:w-[380px]">
              <div className="pointer-events-auto flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  aria-expanded={leftPanel === 'anatomy'}
                  onClick={() => setLeftPanel((p) => (p === 'anatomy' ? null : 'anatomy'))}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold shadow-xl backdrop-blur-md transition-colors cursor-pointer ${
                    leftPanel === 'anatomy'
                      ? 'border-[#e8c498] bg-[#e8c498] text-zinc-950'
                      : 'border-white/15 bg-[#1b1010]/95 text-zinc-200 hover:border-sky-400/60 hover:text-white'
                  }`}
                >
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                      leftPanel === 'anatomy' ? 'bg-zinc-950/15 text-zinc-950' : 'bg-sky-500/20 text-sky-400'
                    }`}
                  >
                    <Crosshair className="h-3.5 w-3.5" />
                  </span>
                  <span>Анатомия</span>
                </button>

                <button
                  type="button"
                  aria-expanded={leftPanel === 'layers'}
                  onClick={() => setLeftPanel((p) => (p === 'layers' ? null : 'layers'))}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold shadow-xl backdrop-blur-md transition-colors cursor-pointer ${
                    leftPanel === 'layers'
                      ? 'border-[#e8c498] bg-[#e8c498] text-zinc-950'
                      : 'border-white/15 bg-[#1b1010]/95 text-zinc-200 hover:border-emerald-400/60 hover:text-white'
                  }`}
                >
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                      leftPanel === 'layers' ? 'bg-zinc-950/15 text-zinc-950' : 'bg-emerald-500/20 text-emerald-400'
                    }`}
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                  </span>
                  <span>Слои</span>
                </button>
              </div>

              {leftPanel !== null && (
                <div className="anatomy-menu-list pointer-events-auto min-h-0 w-full overflow-y-auto overscroll-contain rounded-2xl border border-white/15 bg-[#1b1010]/96 p-2.5 shadow-2xl backdrop-blur-md">
                    {leftPanel === 'anatomy'
                      ? renderAnatomyZones(true, isDesktopLayout)
                      : renderLayersList(true, 'desktop')}
                </div>
              )}

              {isDesktopLayout && renderStructureCallout('desktop')}
            </div>
          </div>

          {/* Top-Right: 3 Equal Buttons in a Row + 3 Mutually-Exclusive Popout Menus (Sound, Modes, Cameras, Gender) */}
          <div
            ref={topRightMenuRef}
            className="anatomy-tools pointer-events-none absolute top-2.5 right-2.5 bottom-2.5 z-30 flex flex-col items-end gap-1.5 sm:top-3 sm:right-3"
          >
            <div className="pointer-events-auto flex items-center justify-end gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => handleSelectLayer('cutaway')}
                aria-label="Сагиттальный разрез 3D-модели"
                aria-pressed={state.layers.cutaway}
                title={state.layers.cutaway ? 'Выключить разрез' : 'Включить разрез'}
                className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border shadow-xl transition-all cursor-pointer sm:h-9 sm:w-9 lg:backdrop-blur-md ${
                  state.layers.cutaway
                    ? 'border-sky-400/80 bg-sky-500/35 text-sky-100 ring-2 ring-sky-400/35'
                    : 'border-white/15 bg-[#1b1010]/95 text-zinc-200 hover:border-sky-400/60 hover:text-sky-200'
                }`}
              >
                <Scissors className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </button>

              <VoiceVolumeButton
                soundOn={state.soundOn}
                volume={state.volume}
                isOpen={activeRightMenu === 'volume'}
                onOpenChange={(open) => setActiveRightMenu(open ? 'volume' : null)}
                onToggleSound={() => setState((p) => ({ ...p, soundOn: !p.soundOn }))}
                onChangeVolume={(volume) => setState((p) => ({ ...p, volume }))}
                sizeClass="h-8 w-8 sm:h-9 sm:w-9"
              />

              <button
                type="button"
                onClick={handleToggleFullscreen}
                aria-label={isFullscreen ? 'Выйти из полноэкранного режима' : 'Развернуть на весь экран'}
                aria-pressed={isFullscreen}
                title={isFullscreen ? 'Выйти из полноэкранного режима' : 'На весь экран'}
                className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border shadow-xl transition-all cursor-pointer sm:h-9 sm:w-9 lg:backdrop-blur-md ${
                  isFullscreen
                    ? 'border-[#e8c498] bg-[#e8c498] text-zinc-950'
                    : 'border-[#e8c498]/70 bg-[#1b1010]/95 text-[#e8c498] hover:bg-[#e8c498] hover:text-zinc-950'
                }`}
              >
                {isFullscreen ? (
                  <Minimize2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                ) : (
                  <Maximize2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                )}
              </button>
            </div>

            {/* Row 1: Display Modes Pill */}
            <div className="pointer-events-auto flex items-center justify-end">
              <div
                role="group"
                aria-label="Режим отображения"
                className="inline-flex items-center rounded-full border border-white/15 bg-[#231411]/96 p-1 shadow-xl lg:backdrop-blur-md"
              >
                <button
                  type="button"
                  onClick={() =>
                    setActiveRightMenu((v) => (v === 'modes' ? null : 'modes'))
                  }
                  title={activeRightMenu === 'modes' ? 'Свернуть режимы' : 'Раскрыть режимы'}
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#e8c498] to-amber-500 text-zinc-950 shadow-sm transition-transform hover:scale-105 cursor-pointer"
                >
                  <Layers className="h-4 w-4" />
                </button>
                <div
                  className={`flex items-center overflow-hidden whitespace-nowrap transition-all duration-300 ease-out ${
                    activeRightMenu === 'modes'
                      ? 'mx-1 max-w-[260px] gap-0.5 opacity-100'
                      : 'mx-0 max-w-0 opacity-0'
                  }`}
                >
                  {VIEW_MODE_OPTIONS.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      tabIndex={activeRightMenu === 'modes' ? 0 : -1}
                      onClick={() => setState((p) => ({ ...p, viewMode: m.id }))}
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold transition-colors cursor-pointer sm:px-2.5 sm:py-1 sm:text-[11px] ${
                        state.viewMode === m.id
                          ? 'bg-[#e8c498] text-zinc-950 shadow-sm'
                          : 'text-zinc-300 hover:text-white'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setActiveRightMenu((v) => (v === 'modes' ? null : 'modes'))
                  }
                  aria-expanded={activeRightMenu === 'modes'}
                  title={activeRightMenu === 'modes' ? 'Свернуть панель режимов' : 'Раскрыть панель режимов'}
                  className="ml-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.06] text-zinc-300 transition-colors hover:border-[#e8c498]/60 hover:text-[#e8c498] cursor-pointer"
                >
                  <ChevronRight
                    className={`h-4 w-4 transition-transform duration-300 ${
                      activeRightMenu === 'modes' ? '' : 'rotate-180'
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* Row 2: Camera Presets Pill with Cyan Eye Badge */}
            <div className="pointer-events-auto flex items-center justify-end">
              <div
                role="group"
                aria-label="Ракурс камеры"
                className="inline-flex items-center rounded-full border border-white/15 bg-[#231411]/96 p-1 shadow-xl lg:backdrop-blur-md"
              >
                <button
                  type="button"
                  onClick={() =>
                    setActiveRightMenu((v) => (v === 'cameras' ? null : 'cameras'))
                  }
                  title={activeRightMenu === 'cameras' ? 'Свернуть ракурсы' : 'Раскрыть ракурсы'}
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-sky-400 to-cyan-500 text-zinc-950 shadow-sm transition-transform hover:scale-105 cursor-pointer"
                >
                  <Eye className="h-4 w-4" />
                </button>
                <div
                  className={`flex items-center overflow-hidden whitespace-nowrap transition-all duration-300 ease-out ${
                    activeRightMenu === 'cameras'
                      ? 'mx-1 max-w-[290px] gap-0.5 opacity-100'
                      : 'mx-0 max-w-0 opacity-0'
                  }`}
                >
                  {CAMERA_OPTIONS.map((cam) => (
                    <button
                      key={cam.id}
                      type="button"
                      tabIndex={activeRightMenu === 'cameras' ? 0 : -1}
                      onClick={() => {
                        setState((p) => ({ ...p, cameraFocus: cam.id }));
                        setCameraSnapNonce((n) => n + 1);
                      }}
                      className={`rounded-full px-2 py-0.5 text-[10px] font-medium transition-colors cursor-pointer sm:px-2.5 sm:text-[11px] ${
                        state.cameraFocus === cam.id
                          ? 'bg-white text-zinc-950'
                          : 'text-zinc-300 hover:text-white'
                      }`}
                    >
                      {cam.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setActiveRightMenu((v) => (v === 'cameras' ? null : 'cameras'))
                  }
                  aria-expanded={activeRightMenu === 'cameras'}
                  title={activeRightMenu === 'cameras' ? 'Свернуть панель ракурсов' : 'Раскрыть панель ракурсов'}
                  className="ml-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.06] text-zinc-300 transition-colors hover:border-sky-400/60 hover:text-sky-300 cursor-pointer"
                >
                  <ChevronRight
                    className={`h-4 w-4 transition-transform duration-300 ${
                      activeRightMenu === 'cameras' ? '' : 'rotate-180'
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* Row 3 (Mobile/Tablet): Voice Type Pill colored by gender directly beneath Eye icon */}
            <div className="pointer-events-auto flex items-center justify-end lg:hidden">
              {(() => {
                const activeVt =
                  VOICE_TYPE_UI_OPTIONS.find((vt) => vt.id === state.voiceType) ?? VOICE_TYPE_UI_OPTIONS[1];
                return (
                  <div
                    role="group"
                    aria-label="Тип голоса"
                    className="inline-flex items-center rounded-full border border-white/15 bg-[#231411]/96 p-1 shadow-xl lg:backdrop-blur-md"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setActiveRightMenu((v) => (v === 'voiceType' ? null : 'voiceType'))
                      }
                      title={`Тип голоса: ${activeVt.label}`}
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${activeVt.badgeBg} shadow-sm transition-all hover:scale-105 cursor-pointer`}
                    >
                      <VoiceGenderIcon voiceType={activeVt.id} />
                    </button>
                    <div
                      className={`flex items-center overflow-hidden whitespace-nowrap transition-all duration-300 ease-out ${
                        activeRightMenu === 'voiceType'
                          ? 'mx-1 max-w-[260px] gap-0.5 opacity-100'
                          : 'mx-0 max-w-0 opacity-0'
                      }`}
                    >
                      {VOICE_TYPE_UI_OPTIONS.map((vt) => (
                        <button
                          key={vt.id}
                          type="button"
                          tabIndex={activeRightMenu === 'voiceType' ? 0 : -1}
                          onClick={() =>
                            setState((p) => ({ ...p, voiceType: vt.id, pitchHz: vt.hz }))
                          }
                          className={`rounded-full px-2 py-0.5 text-[10px] transition-colors cursor-pointer sm:px-2.5 sm:text-[11px] ${
                            state.voiceType === vt.id
                              ? vt.activeBtn
                              : 'text-zinc-300 hover:text-white'
                          }`}
                        >
                          {vt.label}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveRightMenu((v) => (v === 'voiceType' ? null : 'voiceType'))
                      }
                      aria-expanded={activeRightMenu === 'voiceType'}
                      title={activeRightMenu === 'voiceType' ? 'Свернуть выбор типа голоса' : 'Выбрать тип голоса'}
                      className="ml-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.06] text-zinc-300 transition-colors hover:border-white/30 hover:text-white cursor-pointer"
                    >
                      <ChevronRight
                        className={`h-4 w-4 transition-transform duration-300 ${
                          activeRightMenu === 'voiceType' ? '' : 'rotate-180'
                        }`}
                      />
                    </button>
                  </div>
                );
              })()}
            </div>

            {/* Row 4: Acoustic Response Icon + Popover */}
            <div className="pointer-events-auto flex items-center justify-end">
              <button
                type="button"
                onClick={() => setActiveRightMenu((v) => (v === 'acoustic' ? null : 'acoustic'))}
                aria-expanded={activeRightMenu === 'acoustic'}
                aria-controls={activeRightMenu === 'acoustic' ? 'anatomy-acoustic-response' : undefined}
                aria-label={activeRightMenu === 'acoustic' ? 'Закрыть акустический отклик' : 'Акустический отклик: звонкость и нагрузка'}
                title={activeRightMenu === 'acoustic' ? 'Закрыть акустический отклик' : 'Акустический отклик'}
                className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border shadow-xl transition-all cursor-pointer sm:h-9 sm:w-9 lg:backdrop-blur-md ${
                  activeRightMenu === 'acoustic'
                    ? 'border-[#e8c498] bg-[#e8c498] text-zinc-950'
                    : 'border-white/15 bg-[#231411]/96 text-emerald-300 hover:border-emerald-400/60 hover:text-emerald-200'
                }`}
              >
                {activeRightMenu === 'acoustic' ? <X className="h-4 w-4" /> : <Activity className="h-4 w-4" />}
              </button>

              {activeRightMenu === 'acoustic' && (
                <div id="anatomy-acoustic-response" className="anatomy-readout w-[min(295px,calc(100vw-74px))] rounded-2xl border border-[#e8c498]/35 bg-[#1b1010]/98 p-3 shadow-2xl backdrop-blur-md">
                  <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2">
                    <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#e8c498]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#e8c498]" />
                      Акустический отклик
                    </span>
                    <button
                      type="button"
                      onClick={() => setReadoutGuideOpen((v) => !v)}
                      className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/[0.04] px-2 py-0.5 text-[10px] font-semibold text-zinc-300 hover:border-[#e8c498]/50 hover:text-white cursor-pointer"
                    >
                      <HelpCircle className="h-3 w-3" />
                      <span>Справка</span>
                    </button>
                  </div>

                  {readoutGuideOpen && (
                    <div className="mt-2 space-y-1 rounded-xl border border-[#e8c498]/25 bg-[#231411] p-2 text-[10.5px] leading-relaxed text-zinc-300">
                      <p>
                        <strong className="text-[#e8c498]">Звонкость (%)</strong> — усиление певческой форманты 2.2–3.4 кГц (твэнг).
                      </p>
                      <p>
                        <strong className="text-emerald-400">Нагрузка (%)</strong> — до 45% свободно, выше 70% — риск гортанного зажима.
                      </p>
                    </div>
                  )}

                  <div className="mt-2.5 grid grid-cols-2 gap-2">
                    <div className="rounded-xl border border-[#e8c498]/25 bg-[#281917] p-2.5">
                      <div className="mb-1.5 flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-zinc-100">Звонкость</span>
                        <span className="font-mono text-xs font-bold text-[#e8c498]">
                          {metrics.twangScore}%
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-900">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-amber-500 to-rose-400 transition-all duration-150"
                          style={{ width: `${metrics.twangScore}%` }}
                        />
                      </div>
                    </div>
                    <div className="rounded-xl border border-white/12 bg-[#281917] p-2.5">
                      <div className="mb-1.5 flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-zinc-100">Нагрузка</span>
                        <span
                          className={`font-mono text-xs font-bold ${
                            metrics.loadStatus === 'high'
                              ? 'text-rose-400'
                              : metrics.loadStatus === 'moderate'
                                ? 'text-amber-400'
                                : 'text-emerald-400'
                          }`}
                        >
                          {metrics.loadScore}%
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-900">
                        <div
                          className={`h-full rounded-full transition-all duration-150 ${
                            metrics.loadStatus === 'high'
                              ? 'bg-rose-500'
                              : metrics.loadStatus === 'moderate'
                                ? 'bg-amber-400'
                                : 'bg-emerald-400'
                          }`}
                          style={{ width: `${metrics.loadScore}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Row 5: Tract Formant Spectrum Icon + Popover */}
            <div className="pointer-events-auto flex items-center justify-end">
              <button
                type="button"
                onClick={() => setActiveRightMenu((v) => (v === 'spectrum' ? null : 'spectrum'))}
                aria-expanded={activeRightMenu === 'spectrum'}
                aria-controls={activeRightMenu === 'spectrum' ? 'anatomy-tract-spectrum' : undefined}
                aria-label={activeRightMenu === 'spectrum' ? 'Закрыть спектр тракта' : 'Спектр тракта и форманты F1–F4'}
                title={activeRightMenu === 'spectrum' ? 'Закрыть спектр тракта' : 'Спектр тракта'}
                className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border shadow-xl transition-all cursor-pointer sm:h-9 sm:w-9 lg:backdrop-blur-md ${
                  activeRightMenu === 'spectrum'
                    ? 'border-[#e8c498] bg-[#e8c498] text-zinc-950'
                    : 'border-white/15 bg-[#231411]/96 text-violet-300 hover:border-violet-400/60 hover:text-violet-200'
                }`}
              >
                {activeRightMenu === 'spectrum' ? <X className="h-4 w-4" /> : <BarChart3 className="h-4 w-4" />}
              </button>

              {activeRightMenu === 'spectrum' && (
                <div id="anatomy-tract-spectrum" className="anatomy-readout w-[min(340px,calc(100vw-74px))] rounded-2xl border border-[#e8c498]/35 bg-[#1b1010]/98 p-3 shadow-2xl backdrop-blur-md">
                  <FormantSpectrumPlot state={state} />
                </div>
              )}
            </div>
          </div>

          {/* Bottom-Left: Collapsible Vocal Folds PiP */}
          <div className="pointer-events-none absolute bottom-2.5 left-2.5 z-20 flex flex-col items-start gap-2 sm:bottom-3 sm:left-3">
            <VoiceFoldsPiP
              state={state}
              compact={!isDesktopLayout && (activeRightMenu === 'acoustic' || activeRightMenu === 'spectrum')}
              onToggle={() => setActiveRightMenu(null)}
              onFocusTopView={() => {
                setState((p) => ({
                  ...p,
                  cameraFocus: p.cameraFocus === 'top' ? 'general' : 'top',
                }));
                setCameraSnapNonce((n) => n + 1);
              }}
            />
          </div>

          {/* Bottom-Right: Compact Icon Reset Button */}
          <div className="pointer-events-none absolute bottom-2.5 right-2.5 z-20 sm:bottom-3 sm:right-3">
            <button
              type="button"
              onClick={() => {
                setState(INITIAL_VOICE_ANATOMY_STATE);
                setCameraSnapNonce((n) => n + 1);
                setPinnedStructureId(null);
              }}
              aria-label="Сбросить ракурс, звуки и настройки"
              title="Сбросить"
              className="pointer-events-auto inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-[#1b1010]/95 text-zinc-200 shadow-2xl transition-all hover:border-[#e8c498]/70 hover:text-[#e8c498] lg:backdrop-blur-md cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>

          {/* Bottom-Center Floating Telemetry Directly on the 3D Scene */}
          <div className="pointer-events-none absolute bottom-3.5 left-[176px] right-[56px] z-20 hidden justify-center text-center md:flex [@media(min-width:1460px)]:left-1/2 [@media(min-width:1460px)]:right-auto [@media(min-width:1460px)]:-translate-x-1/2">
            <div className="max-w-full truncate whitespace-nowrap text-xs font-bold tracking-wide text-white [text-shadow:0_1px_1px_rgba(0,0,0,1),0_-1px_1px_rgba(0,0,0,0.92),1px_0_1px_rgba(0,0,0,0.95),-1px_0_1px_rgba(0,0,0,0.95),0_2px_10px_rgba(0,0,0,1),0_0_18px_rgba(0,0,0,0.92)] xl:text-[13px] 2xl:text-sm">
              <span>{metrics.noteLabel}</span>
              <span className="mx-1.5 text-zinc-500">·</span>
              <span className="text-sky-300">механизм: {metrics.mechanismLabel}</span>
              <span className="mx-1.5 text-zinc-500">·</span>
              <span className="font-mono text-[#e8c498]">
                F1 {dynFormants.f1} · F2 {dynFormants.f2} · F3 {dynFormants.f3} Гц
              </span>
            </div>
          </div>

          {/* Floating Structure Description Overlay (Mobile/Tablet: bottom above PiP & controls; Desktop uses inline under Анатомия|Слои) */}
          {!isDesktopLayout && renderStructureCallout('mobile')}
        </div>

        {/* RIGHT STUDIO CONTROL SIDEBAR */}
        <aside className="flex flex-col border-t border-white/10 bg-[#211210] lg:h-full lg:overflow-hidden lg:border-t-0 lg:border-l">
          {/* Pinned Studio Header: Quick Vowels (Tablet/Desktop Only) + Elevated 5-Tab Bar */}
          <div className="shrink-0 space-y-2 border-b border-white/10 p-2.5 sm:p-3">
            {/* Quick Vowels Bar (Hidden on mobile so tab controls & sliders are visible right away) */}
            <div className="hidden md:grid grid-cols-6 gap-1">
              {VOWEL_TARGETS.slice(0, 6).map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => handleSelectVowel(v.id)}
                  className={`h-8 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    state.activeVowelId === v.id
                      ? 'bg-[#e8c498] text-zinc-950 shadow-sm'
                      : 'border border-white/10 bg-white/[0.04] text-zinc-300 hover:bg-white/[0.1]'
                  }`}
                >
                  {v.shortLabel}
                </button>
              ))}
            </div>

            {/* Mobile Horizontal Slider Tabs (7 tabs incl. Анатомия/Слои) + Desktop 5-Column Tab Bar */}
            <div className="relative px-11 lg:static lg:px-0">
              <div
                ref={tabsSliderRef}
                role="tablist"
                aria-label="Разделы управления"
                onScroll={updateTabsScrollHint}
                className="flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden snap-x snap-proximity touch-pan-x lg:grid lg:grid-cols-5 lg:overflow-visible"
              >
                {STUDIO_TABS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={state.activeTab === t.id}
                    onClick={(e) => {
                      setState((p) => ({ ...p, activeTab: t.id }));
                      e.currentTarget.scrollIntoView({
                        behavior: 'smooth',
                        inline: 'center',
                        block: 'nearest',
                      });
                    }}
                    className={`inline-flex shrink-0 snap-center items-center justify-center whitespace-nowrap rounded-xl border px-3.5 py-2.5 text-[12px] font-semibold transition-all cursor-pointer lg:px-1 lg:text-xs ${
                      t.mobileOnly ? 'lg:hidden' : ''
                    } ${
                      state.activeTab === t.id
                        ? 'border-[#e8c498] bg-[#e8c498] text-zinc-950 font-bold shadow-md'
                        : 'border-white/12 bg-white/[0.04] text-zinc-200 hover:border-white/25 hover:bg-white/[0.1] hover:text-white'
                    }`}
                  >
                    <span>{t.label}</span>
                  </button>
                ))}
              </div>

              {tabsScrollHint.left && (
                <div className="absolute inset-y-0 left-0 flex items-center lg:hidden">
                  <button
                    type="button"
                    aria-label="Прокрутить разделы влево"
                    onClick={() =>
                      tabsSliderRef.current?.scrollBy({ left: -160, behavior: 'smooth' })
                    }
                    className="pointer-events-auto inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#e8c498]/55 bg-[#39231c] text-[#e8c498] shadow-lg transition-transform active:scale-95 cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                </div>
              )}

              {tabsScrollHint.right && (
                <div className="absolute inset-y-0 right-0 flex items-center lg:hidden">
                  <button
                    type="button"
                    aria-label="Прокрутить разделы вправо"
                    onClick={() =>
                      tabsSliderRef.current?.scrollBy({ left: 160, behavior: 'smooth' })
                    }
                    className="pointer-events-auto inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#e8c498]/70 bg-[#40271e] text-[#e8c498] shadow-[0_0_12px_rgba(226,168,86,0.28)] transition-transform active:scale-95 cursor-pointer"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Keep the controls scrollable independently of the model. */}
          <div ref={controlsRef} className="anatomy-scroll space-y-3.5 p-3 text-xs sm:p-3.5 lg:flex-1 lg:min-h-0 lg:overflow-y-auto">
            {/* TAB 1: MODES / РЕЖИМЫ */}
            {state.activeTab === 'modes' && (
              <>
                <div className="grid grid-cols-2 gap-1.5">
                  {PEDAGOGY_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleSelectPreset(p.id)}
                      className={`rounded-xl border px-2.5 py-2 text-left text-[11.5px] font-semibold transition-all cursor-pointer ${
                        state.activePresetId === p.id
                          ? 'border-[#e8c498] bg-[#e8c498]/20 text-white'
                          : 'border-white/10 bg-white/[0.03] text-zinc-300 hover:bg-white/[0.08]'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>

                {activePreset && (
                  <div className="rounded-xl border border-white/10 bg-[#140909] p-3">
                    <div className="font-semibold text-white">{activePreset.label}</div>
                    <p className="mt-1 text-[11.5px] leading-relaxed text-zinc-300">
                      {activePreset.description}
                    </p>
                  </div>
                )}
              </>
            )}

            {/* TAB 2: VOCAL FOLDS & BREATHING / СВЯЗКИ */}
            {state.activeTab === 'folds' && (
              <>
                <div>
                  <div className="mb-1.5 text-[10.5px] font-bold uppercase tracking-wider text-zinc-400">
                    Режим голосовых связок
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        { id: 'open', label: 'Вдох (разведены)' },
                        { id: 'closed', label: 'Сомкнуты' },
                        { id: 'vibrating', label: 'Вибрируют' },
                      ] as { id: GlottisState; label: string }[]
                    ).map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() =>
                          setState((p) => ({
                            ...p,
                            glottis: g.id,
                            foldClosure:
                              g.id === 'vibrating' && p.glottis === 'open'
                                ? Math.max(54, p.foldClosure)
                                : p.foldClosure,
                            activePresetId:
                              g.id === 'open'
                                ? 'breathing'
                                : p.activePresetId === 'breathing'
                                  ? null
                                  : p.activePresetId,
                          }))
                        }
                        className={`rounded-lg border px-2 py-1.5 text-[11px] font-medium cursor-pointer ${
                          state.glottis === g.id
                            ? 'border-[#e8c498] bg-[#e8c498]/20 text-white'
                            : 'border-white/10 bg-white/[0.03] text-zinc-300'
                        }`}
                      >
                        {g.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="hidden lg:block">
                  <div className="mb-1.5 text-[10.5px] font-bold uppercase tracking-wider text-zinc-400">
                    Тип голоса (размер тракта)
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {VOICE_TYPE_UI_OPTIONS.map((vt) => (
                      <button
                        key={vt.id}
                        type="button"
                        onClick={() => setState((p) => ({ ...p, voiceType: vt.id, pitchHz: vt.hz }))}
                        className={`rounded-lg border px-2 py-1.5 text-[11px] font-medium cursor-pointer ${
                          state.voiceType === vt.id
                            ? 'border-sky-400 bg-sky-500/20 text-white'
                            : 'border-white/10 bg-white/[0.03] text-zinc-300'
                        }`}
                      >
                        {vt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="mb-0.5 flex justify-between text-[11px]">
                    <span className="text-zinc-300">Высота тона (наклон перстнещит.)</span>
                    <span className="font-mono text-[#e8c498]">{state.pitchHz} Гц</span>
                  </div>
                  <TouchSafeRange
                    ariaLabel="Высота тона"
                    min={70}
                    max={450}
                    step={1}
                    value={state.pitchHz}
                    onChange={(pitchHz) =>
                      setState((p) => ({ ...p, pitchHz, activePresetId: null }))
                    }
                    accentColor="#e8c498"
                  />
                </div>

                <div>
                  <div className="mb-0.5 flex justify-between text-[11px]">
                    <span className="text-zinc-300">Давление лёгких / Опора диафрагмы</span>
                    <span className="font-mono text-emerald-300">
                      {Math.round(((state.subglotticPressure - 2) / 22) * 100)}%
                    </span>
                  </div>
                  <TouchSafeRange
                    ariaLabel="Давление лёгких и опора диафрагмы"
                    min={2}
                    max={24}
                    step={1}
                    value={state.subglotticPressure}
                    onChange={(subglotticPressure) =>
                      setState((p) => ({
                        ...p,
                        subglotticPressure,
                        activePresetId: null,
                      }))
                    }
                    accentColor="#34d399"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="mb-0.5 flex justify-between text-[11px]">
                      <span className="text-zinc-300">Смыкание</span>
                      <span className="font-mono text-amber-300">{state.foldClosure}%</span>
                    </div>
                    <TouchSafeRange
                      ariaLabel="Смыкание голосовых складок"
                      min={10}
                      max={100}
                      step={1}
                      value={state.foldClosure}
                      onChange={(foldClosure) =>
                        setState((p) => ({
                          ...p,
                          foldClosure,
                          activePresetId: null,
                        }))
                      }
                      accentColor="#fbbf24"
                    />
                  </div>
                  <div>
                    <div className="mb-0.5 flex justify-between text-[11px]">
                      <span className="text-zinc-300">Толщина</span>
                      <span className="font-mono text-rose-300">{state.foldThickness}%</span>
                    </div>
                    <TouchSafeRange
                      ariaLabel="Толщина голосовых складок"
                      min={15}
                      max={100}
                      step={1}
                      value={state.foldThickness}
                      onChange={(foldThickness) =>
                        setState((p) => ({
                          ...p,
                          foldThickness,
                          activePresetId: null,
                        }))
                      }
                      accentColor="#fb7185"
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-0.5 flex justify-between text-[11px]">
                    <span className="text-zinc-300">Придыхание (утечка воздуха)</span>
                    <span className="font-mono text-sky-300">{Math.round(state.breathiness * 100)}%</span>
                  </div>
                  <TouchSafeRange
                    ariaLabel="Придыхание"
                    min={0}
                    max={1}
                    step={0.02}
                    value={state.breathiness}
                    onChange={(breathiness) => setState((p) => ({ ...p, breathiness }))}
                    accentColor="#38bdf8"
                  />
                </div>

                <div>
                  <div className="mb-1 text-[10.5px] font-bold uppercase tracking-wider text-zinc-400">
                    Стробоскопия связок
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        { id: 'slow', label: 'Медленно' },
                        { id: 'fast', label: 'Быстрее' },
                        { id: 'off', label: 'Реально' },
                      ] as { id: StroboRate; label: string }[]
                    ).map((sr) => (
                      <button
                        key={sr.id}
                        type="button"
                        onClick={() => setState((p) => ({ ...p, stroboRate: sr.id }))}
                        className={`rounded-lg border px-2 py-1 text-[11px] cursor-pointer ${
                          state.stroboRate === sr.id
                            ? 'border-[#e8c498] bg-[#e8c498]/20 text-white'
                            : 'border-white/10 bg-white/[0.03] text-zinc-300'
                        }`}
                      >
                        {sr.label}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* TAB 3: LARYNX & THROAT / ГОРТАНЬ */}
            {state.activeTab === 'larynx' && (
              <>
                <div>
                  <div className="mb-0.5 flex justify-between text-[11px]">
                    <span className="text-zinc-300">Высота гортани</span>
                    <span className="font-mono text-[#e8c498]">
                      {state.larynxHeight > 0 ? '+' : ''}
                      {Math.round((state.larynxHeight / 10) * 100)}%
                    </span>
                  </div>
                  <TouchSafeRange
                    ariaLabel="Высота гортани"
                    min={-10}
                    max={10}
                    step={0.5}
                    value={state.larynxHeight}
                    onChange={(larynxHeight) =>
                      setState((p) => ({
                        ...p,
                        larynxHeight,
                        activePresetId: null,
                      }))
                    }
                    accentColor="#e8c498"
                  />
                  <div className="mt-0.5 flex justify-between text-[10px] text-zinc-500">
                    <span>Низкая (оперный объём)</span>
                    <span>Высокая (поп / твэнг)</span>
                  </div>
                </div>

                <div>
                  <div className="mb-0.5 flex justify-between text-[11px]">
                    <span className="text-zinc-300">Твэнг (сужение надгортанника)</span>
                    <span className="font-mono text-amber-300">{state.twang}%</span>
                  </div>
                  <TouchSafeRange
                    ariaLabel="Твэнг"
                    min={0}
                    max={100}
                    step={1}
                    value={state.twang}
                    onChange={(twang) =>
                      setState((p) => ({ ...p, twang, activePresetId: null }))
                    }
                    accentColor="#fbbf24"
                  />
                </div>

                <div>
                  <div className="mb-0.5 flex justify-between text-[11px]">
                    <span className="text-zinc-300">Ложные складки (степень зажима)</span>
                    <span className="font-mono text-rose-300">{state.falseFolds}%</span>
                  </div>
                  <TouchSafeRange
                    ariaLabel="Ложные складки"
                    min={0}
                    max={100}
                    step={1}
                    value={state.falseFolds}
                    onChange={(falseFolds) =>
                      setState((p) => ({
                        ...p,
                        falseFolds,
                        activePresetId: null,
                      }))
                    }
                    accentColor="#fb7185"
                  />
                </div>

                <div>
                  <div className="mb-0.5 flex justify-between text-[11px]">
                    <span className="text-zinc-300">Ширина глотки («зевок»)</span>
                    <span className="font-mono text-sky-300">{state.pharynxWidth}%</span>
                  </div>
                  <TouchSafeRange
                    ariaLabel="Ширина глотки"
                    min={10}
                    max={100}
                    step={1}
                    value={state.pharynxWidth}
                    onChange={(pharynxWidth) =>
                      setState((p) => ({
                        ...p,
                        pharynxWidth,
                        activePresetId: null,
                      }))
                    }
                    accentColor="#38bdf8"
                  />
                </div>
              </>
            )}

            {/* TAB 4: MOUTH, VOWELS & RESONATORS / РОТ И ГЛАСНЫЕ */}
            {state.activeTab === 'mouth' && (
              <>
                {/* On mobile (< lg), place interactive Vowel Space pad above letter buttons */}
                <div className="flex flex-col gap-3">
                  <div className="order-2 grid grid-cols-3 gap-1 lg:order-1">
                    {VOWEL_TARGETS.map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => handleSelectVowel(v.id)}
                        className={`flex items-baseline gap-1 overflow-hidden rounded-lg border px-1.5 py-1 text-left transition-colors cursor-pointer sm:px-2 ${
                          state.activeVowelId === v.id
                            ? 'border-[#e8c498] bg-[#e8c498]/20 text-white'
                            : 'border-white/10 bg-white/[0.03] text-zinc-300 hover:bg-white/[0.08]'
                        }`}
                      >
                        <span className="shrink-0 font-bold text-[11px]">{v.symbol}</span>
                        <span className="truncate text-[9.5px] text-zinc-400">· {v.hint}</span>
                      </button>
                    ))}
                  </div>

                  <div className="order-1 lg:order-2">
                    <VowelChartAndSpectrum
                      state={state}
                      onDragFormants={handleDragFormants}
                      onSelectVowel={handleSelectVowel}
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-0.5 flex justify-between text-[11px]">
                    <span className="text-zinc-300">Открытие челюсти (ВНЧС)</span>
                    <span className="font-mono text-amber-300">{Math.round(state.jawOpen * 100)}%</span>
                  </div>
                  <TouchSafeRange
                    ariaLabel="Открытие челюсти"
                    min={0.08}
                    max={1}
                    step={0.02}
                    value={state.jawOpen}
                    onChange={(jawOpen) => setState((p) => ({ ...p, jawOpen }))}
                    accentColor="#e8c498"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="mb-0.5 flex justify-between text-[11px]">
                      <span className="text-zinc-300">Губы</span>
                      <span className="font-mono text-pink-300">
                        {state.lipRound > 0.25 ? 'трубочка' : state.lipRound < -0.15 ? 'улыбка' : 'нейтр.'}
                      </span>
                    </div>
                    <TouchSafeRange
                      ariaLabel="Округление губ"
                      min={-0.6}
                      max={1}
                      step={0.04}
                      value={state.lipRound}
                      onChange={(lipRound) => setState((p) => ({ ...p, lipRound }))}
                      accentColor="#f472b6"
                    />
                  </div>
                  <div>
                    <div className="mb-0.5 flex justify-between text-[11px]">
                      <span className="text-zinc-300">Мягкое нёбо</span>
                      <span className="font-mono text-purple-300">{Math.round(state.velumLowered * 100)}%</span>
                    </div>
                    <TouchSafeRange
                      ariaLabel="Положение мягкого нёба"
                      min={0}
                      max={1}
                      step={0.04}
                      value={state.velumLowered}
                      onChange={(velumLowered) =>
                        setState((p) => ({ ...p, velumLowered }))
                      }
                      accentColor="#c084fc"
                    />
                  </div>
                </div>
              </>
            )}

            {/* TAB 5: CONSONANTS & RUSSIAN SPEECH / СЛОГИ И РЕЧЬ */}
            {state.activeTab === 'speech' && (
              <div className="flex flex-col gap-3.5">
                <div className="order-2 space-y-3 lg:order-1">
                  {CONSONANT_GROUPS.map((grp) => (
                    <div key={grp.place} className="space-y-1">
                      <div className="text-[10px] font-bold uppercase tracking-[0.12em] text-zinc-400">
                        {grp.heading}
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        {CONSONANT_TARGETS.filter((c) => c.place === grp.place).map((cons) => (
                          <button
                            key={cons.id}
                            type="button"
                            onClick={() => handleTriggerConsonant(cons)}
                            className={`flex items-center justify-center gap-1.5 rounded-xl border py-1.5 transition-all cursor-pointer ${
                              state.activeConsonantId === cons.id
                                ? 'border-[#e8c498] bg-[#e8c498]/25 text-white'
                                : 'border-white/10 bg-white/[0.04] text-zinc-200 hover:bg-white/[0.09]'
                            }`}
                          >
                            <span className="font-bold">{cons.symbol}</span>
                            <span className="text-[11px] text-amber-300">
                              {cons.symbol}
                              {vowelShort}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}

                  <div className="rounded-xl border border-white/10 bg-[#140909] p-2.5 text-[11px] text-zinc-300">
                    <strong className="text-white">
                      Слог {activeConsonant.symbol}
                      {vowelShort}:
                    </strong>{' '}
                    {activeConsonant.description}
                  </div>
                </div>

                {/* On mobile (< lg), place Speech Phrase Synthesizer above consonants without preset phrase pills */}
                <div className="order-1 space-y-2 border-b border-white/10 pb-3 lg:order-2 lg:border-b-0 lg:border-t lg:pb-0 lg:pt-2.5">
                  <div className="text-[10.5px] font-bold uppercase tracking-wider text-zinc-400">
                    Произнести фразу
                  </div>
                  <textarea
                    id="anatomy-speech-text"
                    name="anatomySpeechText"
                    aria-label="Текст русской фразы для озвучивания"
                    value={speakText}
                    onChange={(e) => setSpeakText(e.target.value)}
                    rows={2}
                    className="w-full rounded-xl border border-white/15 bg-[#160b0a] p-2 text-xs text-white outline-none focus:border-[#e8c498]"
                  />
                  <div className="flex flex-wrap gap-y-1 rounded-lg bg-[#160b0a] p-2 font-mono text-sm font-semibold leading-relaxed sm:text-base">
                    {phonemeFrames.map((tk, idx) => (
                      <span
                        key={`${tk.ipa}-${idx}`}
                        className={`rounded px-1 ${
                          idx === activeTokenIdx
                            ? 'bg-[#e8c498] text-zinc-950 font-bold'
                            : tk.ipa === '·'
                              ? 'text-zinc-600'
                              : 'text-sky-300'
                        }`}
                      >
                        {tk.ipa}
                      </span>
                    ))}
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        { id: 'slow', label: 'Медленно' },
                        { id: 'normal', label: 'Обычный' },
                        { id: 'fast', label: 'Быстро' },
                      ] as { id: SpeakTempo; label: string }[]
                    ).map((tp) => (
                      <button
                        key={tp.id}
                        type="button"
                        onClick={() => setSpeakTempo(tp.id)}
                        className={`rounded-lg border py-1 text-[10.5px] cursor-pointer ${
                          speakTempo === tp.id
                            ? 'border-[#e8c498] bg-[#e8c498]/20 text-white'
                            : 'border-white/10 bg-white/[0.03] text-zinc-300'
                        }`}
                      >
                        {tp.label}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={handleToggleSpeak}
                    className={`flex w-full items-center justify-center gap-2 rounded-xl py-2 text-xs font-bold transition-all cursor-pointer ${
                      isSpeaking
                        ? 'bg-rose-500 text-white hover:bg-rose-400'
                        : 'bg-[#e8c498] text-zinc-950 hover:bg-[#eab86c]'
                    }`}
                  >
                    {isSpeaking ? <Square className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                    <span>{isSpeaking ? 'Остановить' : 'Озвучить фразу'}</span>
                  </button>
                </div>
              </div>
            )}

            {state.activeTab === 'anatomy' && (
              <div className="space-y-2.5 lg:hidden">
                <p className="text-[11px] leading-relaxed text-zinc-400">
                  Нажмите на зону, чтобы выделить её на 3D-модели и увидеть анатомическое описание.
                </p>
                {renderAnatomyZones(true, !isDesktopLayout)}
              </div>
            )}

            {state.activeTab === 'layers' && (
              <div className="space-y-2.5 lg:hidden">
                <p className="text-[11px] leading-relaxed text-zinc-400">
                  Включайте и отключайте анатомические слои, хрящи, мышцы и потоки дыхания.
                </p>
                {renderLayersList(true, 'mobile')}
              </div>
            )}
          </div>
          <div className="shrink-0 border-t border-white/5 px-3 py-1.5 text-center text-[10px] text-zinc-500/80">
            3D-модель: BodyParts3D © DBCLS (CC BY-SA 2.1 JP)
          </div>
        </aside>
      </div>

      {guideOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="voice-anatomy-guide-title"
            className="fixed inset-0 z-[120] flex items-center justify-center bg-black/80 p-2 sm:p-5 backdrop-blur-md"
            onClick={(e) => {
              if (e.target === e.currentTarget) setGuideOpen(false);
            }}
          >
            <div className="flex h-[94dvh] max-h-[900px] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#1b1010] text-zinc-100 shadow-2xl sm:rounded-3xl">
              {/* Pinned Header with Always-Visible Close Button */}
              <div className="shrink-0 flex items-center justify-between gap-3 border-b border-white/10 bg-[#251613] px-4 py-3.5 sm:px-6 sm:py-4">
                <div className="min-w-0">
                  <div className="inline-flex items-center gap-1.5 rounded-full border border-[#e8c498]/35 bg-[#e8c498]/12 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#e8c498]">
                    <HelpCircle className="h-3 w-3" />
                    <span>Интерактивный атлас</span>
                  </div>
                  <h2
                    id="voice-anatomy-guide-title"
                    className="mt-1 font-serif text-lg font-semibold leading-snug text-white sm:text-2xl"
                  >
                    Подробный гид по 3D-модели голоса
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setGuideOpen(false)}
                  aria-label="Закрыть справку"
                  title="Закрыть справку"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-zinc-200 transition-colors hover:border-[#e8c498]/60 hover:bg-white/12 hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Inset Scrollable Body */}
              <div className="anatomy-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6 space-y-6">
                {/* 1. Управление и иконки сцены */}
                <section className="rounded-2xl border border-white/10 bg-[#251613]/85 p-4 sm:p-5">
                  <h3 className="text-sm font-bold uppercase tracking-[0.12em] text-[#e8c498]">
                    1. Навигация и кнопки управления в сцене
                  </h3>
                  <p className="mt-1.5 text-xs sm:text-[13.5px] leading-relaxed text-zinc-300">
                    Крутите модель одним пальцем или мышью, приближайте двумя пальцами или колёсиком, а клик по любому органу подсвечивает его и открывает анатомическое объяснение.
                  </p>
                  <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                    <div className="rounded-xl border border-white/10 bg-[#160b0a] p-3">
                      <div className="flex items-center gap-2 text-xs font-semibold text-white">
                        <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sky-500/25 text-sky-300">
                          <Scissors className="h-3.5 w-3.5" />
                        </span>
                        <span>Сагиттальный разрез</span>
                      </div>
                      <p className="mt-1.5 text-[11.5px] leading-relaxed text-zinc-400">
                        Рассекает голову и шею ровно по средней линии, открывая язык, мягкое нёбо, надгортанник и трахею изнутри.
                      </p>
                    </div>
                    <div className="rounded-xl border border-white/10 bg-[#160b0a] p-3">
                      <div className="flex items-center gap-2 text-xs font-semibold text-white">
                        <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/25 text-emerald-300">
                          <Layers className="h-3.5 w-3.5" />
                        </span>
                        <span>3 режима отображения</span>
                      </div>
                      <p className="mt-1.5 text-[11.5px] leading-relaxed text-zinc-400">
                        <b>Анатомия</b> — натуральные ткани; <b>Сетка</b> — полигональная сетка модели; <b>Просвет</b> — полупрозрачный рентген для обзора связок и потока дыхания.
                      </p>
                    </div>
                    <div className="rounded-xl border border-white/10 bg-[#160b0a] p-3">
                      <div className="flex items-center gap-2 text-xs font-semibold text-white">
                        <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-500/25 text-amber-300">
                          <Eye className="h-3.5 w-3.5" />
                        </span>
                        <span>Ракурсы, голос и звук</span>
                      </div>
                      <p className="mt-1.5 text-[11.5px] leading-relaxed text-zinc-400">
                        Мгновенно переключайте камеры (общий вид, гортань, диафрагма, профиль, полость рта), мужской/женский размер тракта и синтезатор гласных в реальном времени.
                      </p>
                    </div>
                  </div>
                </section>

                {/* 2. Иллюстрированная схема вокального тракта */}
                <section className="rounded-2xl border border-white/10 bg-[#251613]/85 p-4 sm:p-5">
                  <h3 className="text-sm font-bold uppercase tracking-[0.12em] text-[#e8c498]">
                    2. Как рождается голос: 4 звена 3D-модели
                  </h3>
                  <div className="mt-3.5 grid grid-cols-1 gap-4 lg:grid-cols-[1.15fr_1fr] lg:items-center">
                    <div className="overflow-hidden rounded-xl border border-white/10 bg-[#140909] p-3">
                      <svg
                        viewBox="0 0 460 280"
                        className="h-auto w-full"
                        role="img"
                        aria-label="Схема устройства голосового тракта от диафрагмы до артикуляторов"
                      >
                        <defs>
                          <linearGradient id="guideAirFlow" x1="0" y1="1" x2="0" y2="0">
                            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.25" />
                            <stop offset="55%" stopColor="#34D399" stopOpacity="0.45" />
                            <stop offset="100%" stopColor="#FBBF24" stopOpacity="0.55" />
                          </linearGradient>
                        </defs>
                        {/* Silhouette head & torso */}
                        <path
                          d="M150,255 L150,185 Q148,145 148,118 Q148,74 176,48 Q206,22 246,26 Q282,30 296,62 L308,88 L294,95 L302,112 L292,124 L298,136 Q296,154 274,158 L254,158 L254,195 L286,214 L286,255 Z"
                          fill="#111A2B"
                          stroke="#334155"
                          strokeWidth="1.5"
                        />
                        {/* Nasal & oral cavities */}
                        <path
                          d="M294,88 Q250,74 218,86 Q198,96 196,120 L292,118"
                          fill="#1E293B"
                          stroke="#38BDF8"
                          strokeWidth="1.2"
                          strokeDasharray="3 3"
                        />
                        {/* Tongue */}
                        <path
                          d="M214,142 Q242,118 282,128 Q266,144 218,146 Z"
                          fill="#FB7185"
                          fillOpacity="0.75"
                          stroke="#FDA4AF"
                          strokeWidth="1.2"
                        />
                        {/* Velum / soft palate */}
                        <path
                          d="M242,102 Q220,104 206,122"
                          fill="none"
                          stroke="#F472B6"
                          strokeWidth="4"
                          strokeLinecap="round"
                        />
                        {/* Vocal tract vertical tube + airflow */}
                        <rect
                          x="194"
                          y="120"
                          width="18"
                          height="108"
                          rx="8"
                          fill="url(#guideAirFlow)"
                        />
                        {/* Larynx & Vocal Folds */}
                        <rect
                          x="184"
                          y="156"
                          width="38"
                          height="24"
                          rx="6"
                          fill="#F59E0B"
                          fillOpacity="0.22"
                          stroke="#FBBF24"
                          strokeWidth="1.6"
                        />
                        <line x1="189" y1="168" x2="217" y2="168" stroke="#FDE047" strokeWidth="2.6" />
                        {/* Lungs & Diaphragm */}
                        <ellipse cx="176" cy="236" rx="22" ry="26" fill="#0EA5E9" fillOpacity="0.2" stroke="#38BDF8" strokeWidth="1.3" />
                        <ellipse cx="228" cy="236" rx="22" ry="26" fill="#0EA5E9" fillOpacity="0.2" stroke="#38BDF8" strokeWidth="1.3" />
                        <path d="M150,264 Q202,240 256,264" fill="none" stroke="#38BDF8" strokeWidth="3" strokeLinecap="round" />

                        {/* Callout labels */}
                        <line x1="256" y1="256" x2="318" y2="256" stroke="#38BDF8" strokeWidth="1" />
                        <circle cx="256" cy="256" r="3" fill="#38BDF8" />
                        <text x="325" y="252" fill="#7DD3FC" fontSize="11" fontWeight="700">Дыхание и опора</text>
                        <text x="325" y="266" fill="#94A3B8" fontSize="9.5">Диафрагма, лёгкие, трахея</text>

                        <line x1="222" y1="168" x2="318" y2="168" stroke="#FBBF24" strokeWidth="1" />
                        <circle cx="222" cy="168" r="3" fill="#FBBF24" />
                        <text x="325" y="164" fill="#FDE047" fontSize="11" fontWeight="700">Источник тона (f0)</text>
                        <text x="325" y="178" fill="#94A3B8" fontSize="9.5">Голосовые складки и гортань</text>

                        <line x1="206" y1="115" x2="318" y2="115" stroke="#34D399" strokeWidth="1" />
                        <circle cx="206" cy="115" r="3" fill="#34D399" />
                        <text x="325" y="111" fill="#6EE7B7" fontSize="11" fontWeight="700">Резонатор (F1–F4)</text>
                        <text x="325" y="125" fill="#94A3B8" fontSize="9.5">Глотка, мягкое нёбо, нос</text>

                        <line x1="282" y1="128" x2="318" y2="62" stroke="#FB7185" strokeWidth="1" />
                        <circle cx="282" cy="128" r="3" fill="#FB7185" />
                        <text x="325" y="58" fill="#FDA4AF" fontSize="11" fontWeight="700">Артикуляция</text>
                        <text x="325" y="72" fill="#94A3B8" fontSize="9.5">Язык, губы, нижняя челюсть</text>
                      </svg>
                    </div>

                    <div className="space-y-2.5 text-xs leading-relaxed">
                      <div className="rounded-xl border border-sky-400/25 bg-sky-500/8 p-3">
                        <div className="font-bold text-sky-300">Дыхание (Мотор)</div>
                        <p className="mt-1 text-zinc-300">
                          Диафрагма опускается на вдохе, а на выдохе дозированно подаёт подсвязочное давление через трахею без толчков.
                        </p>
                      </div>
                      <div className="rounded-xl border border-amber-400/25 bg-amber-500/8 p-3">
                        <div className="font-bold text-amber-300">Гортань и связки (Источник)</div>
                        <p className="mt-1 text-zinc-300">
                          Голосовые складки смыкаются и колеблются с основной частотой <b>f0</b>, рождая спектр гармоник.
                        </p>
                      </div>
                      <div className="rounded-xl border border-emerald-400/25 bg-emerald-500/8 p-3">
                        <div className="font-bold text-emerald-300">Резонатор и артикуляторы (Фильтр)</div>
                        <p className="mt-1 text-zinc-300">
                          Форма глотки, положение языка, мягкого нёба (опущено на носовых звуках М/Н) и губ формируют гласные и звонкость.
                        </p>
                      </div>
                    </div>
                  </div>
                </section>

                {/* 3. Биомеханика связок и стробоскопия */}
                <section className="rounded-2xl border border-white/10 bg-[#251613]/85 p-4 sm:p-5">
                  <h3 className="text-sm font-bold uppercase tracking-[0.12em] text-[#e8c498]">
                    3. Режимы связок, стробоскопия и тванг
                  </h3>
                  <div className="mt-3.5 grid grid-cols-1 gap-4 lg:grid-cols-2">
                    <div className="rounded-xl border border-white/10 bg-[#160b0a] p-3.5">
                      <div className="text-xs font-semibold text-white">
                        Что показывает «Зеркало гортани / Стробоскоп»
                      </div>
                      <svg
                        viewBox="0 0 360 112"
                        className="mt-2.5 h-auto w-full"
                        role="img"
                        aria-label="Четыре состояния голосовых связок: вдох, придыхание, плотное смыкание, тванг"
                      >
                        {[
                          { x: 45, title: 'Вдох', gap: 18, color: '#38BDF8', sub: 'Разведены' },
                          { x: 135, title: 'Придыхание', gap: 8, color: '#818CF8', sub: 'Много воздуха' },
                          { x: 225, title: 'Норма', gap: 2.5, color: '#34D399', sub: 'Ровная волна' },
                          { x: 315, title: 'Тванг / Белтинг', gap: 0.8, color: '#F59E0B', sub: 'Яркая воронка' },
                        ].map((st) => (
                          <g key={st.title}>
                            <circle cx={st.x} cy="46" r="30" fill="#131B2E" stroke="#334155" strokeWidth="1.2" />
                            <path
                              d={`M ${st.x} 20 Q ${st.x - 10 - st.gap * 0.45} 46 ${st.x} 72`}
                              fill="none"
                              stroke={st.color}
                              strokeWidth="3.5"
                              strokeLinecap="round"
                            />
                            <path
                              d={`M ${st.x} 20 Q ${st.x + 10 + st.gap * 0.45} 46 ${st.x} 72`}
                              fill="none"
                              stroke={st.color}
                              strokeWidth="3.5"
                              strokeLinecap="round"
                            />
                            <text x={st.x} y="92" textAnchor="middle" fill="#F8FAFC" fontSize="10" fontWeight="700">
                              {st.title}
                            </text>
                            <text x={st.x} y="105" textAnchor="middle" fill="#94A3B8" fontSize="8.5">
                              {st.sub}
                            </text>
                          </g>
                        ))}
                      </svg>
                    </div>

                    <div className="rounded-xl border border-white/10 bg-[#160b0a] p-3.5 space-y-2.5 text-xs leading-relaxed">
                      <div>
                        <span className="font-bold text-amber-300">Тванг (надгортанная воронка):</span>{' '}
                        <span className="text-zinc-300">
                          сужение черпалонадгортанного сфинктера усиливает обертоны в зоне 2.8–3.4 кГц, давая полетность и громкость без перегрузки связок.
                        </span>
                      </div>
                      <div>
                        <span className="font-bold text-rose-300">Индикатор нагрузки (%):</span>{' '}
                        <span className="text-zinc-300">
                          до 45% — свободная зелёная зона; 45–75% — рабочий тонус опоры; выше 75% (красный) — риск зажима корня языка, челюсти и подтягивания гортани.
                        </span>
                      </div>
                      <div>
                        <span className="font-bold text-sky-300">Прямая речь (TTS + Слоги):</span>{' '}
                        <span className="text-zinc-300">
                          введите любую фразу на вкладке «Речь» — 3D-модель синхронно артикулирует губами, языком и нёбом в реальном времени.
                        </span>
                      </div>
                    </div>
                  </div>
                </section>

                {/* 4. Форманты F1-F4 и спектр */}
                <section className="rounded-2xl border border-white/10 bg-[#251613]/85 p-4 sm:p-5">
                  <h3 className="text-sm font-bold uppercase tracking-[0.12em] text-[#e8c498]">
                    4. Как читать спектр формант (F1–F4) внизу справа
                  </h3>
                  <div className="mt-3 grid grid-cols-1 gap-4 lg:grid-cols-[1fr_1.15fr] lg:items-center">
                    <div className="rounded-xl border border-white/10 bg-[#140909] p-3">
                      <svg
                        viewBox="0 0 360 120"
                        className="h-auto w-full"
                        role="img"
                        aria-label="График формант F1, F2, F3 и певческой форманты F4"
                      >
                        <line x1="24" y1="96" x2="344" y2="96" stroke="#334155" strokeWidth="1" />
                        <path
                          d="M28,95 Q55,92 75,30 Q95,88 128,86 Q155,84 176,40 Q198,86 226,84 Q248,80 264,56 Q282,84 300,44 Q318,86 340,94"
                          fill="none"
                          stroke="#e8c498"
                          strokeWidth="2.4"
                        />
                        <circle cx="75" cy="30" r="4" fill="#38BDF8" />
                        <text x="75" y="19" textAnchor="middle" fill="#7DD3FC" fontSize="10" fontWeight="700">F1</text>
                        <circle cx="176" cy="40" r="4" fill="#34D399" />
                        <text x="176" y="29" textAnchor="middle" fill="#6EE7B7" fontSize="10" fontWeight="700">F2</text>
                        <circle cx="264" cy="56" r="4" fill="#FB7185" />
                        <text x="264" y="45" textAnchor="middle" fill="#FDA4AF" fontSize="10" fontWeight="700">F3</text>
                        <circle cx="300" cy="44" r="4" fill="#FACC15" />
                        <text x="300" y="33" textAnchor="middle" fill="#FDE047" fontSize="10" fontWeight="700">F4</text>
                        <text x="75" y="110" textAnchor="middle" fill="#94A3B8" fontSize="8.5">Челюсть</text>
                        <text x="176" y="110" textAnchor="middle" fill="#94A3B8" fontSize="8.5">Язык</text>
                        <text x="264" y="110" textAnchor="middle" fill="#94A3B8" fontSize="8.5">Губы</text>
                        <text x="310" y="110" textAnchor="middle" fill="#94A3B8" fontSize="8.5">Звонкость</text>
                      </svg>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="rounded-xl border border-white/10 bg-[#160b0a] p-2.5">
                        <div className="font-bold text-sky-300">F1 (300–900 Гц)</div>
                        <p className="mt-0.5 text-[11px] text-zinc-400">Растёт при опускании челюсти («А» выше, «И/У» ниже). Отвечает за глубину и «мясо».</p>
                      </div>
                      <div className="rounded-xl border border-white/10 bg-[#160b0a] p-2.5">
                        <div className="font-bold text-emerald-300">F2 (800–2500 Гц)</div>
                        <p className="mt-0.5 text-[11px] text-zinc-400">Растёт, когда спинка языка идёт вперёд («И/Э» яркие, «О/У» собранные).</p>
                      </div>
                      <div className="rounded-xl border border-white/10 bg-[#160b0a] p-2.5">
                        <div className="font-bold text-rose-300">F3 (2200–3000 Гц)</div>
                        <p className="mt-0.5 text-[11px] text-zinc-400">Меняется от округления губ и кончика языка, задаёт объём тембра.</p>
                      </div>
                      <div className="rounded-xl border border-white/10 bg-[#160b0a] p-2.5">
                        <div className="font-bold text-yellow-300">F4 (~3 кГц, Тванг)</div>
                        <p className="mt-0.5 text-[11px] text-zinc-400">Высокая певческая форманта — голос легко прорезает микс и зал.</p>
                      </div>
                    </div>
                  </div>
                </section>
              </div>

              {/* Pinned Bottom Action Bar */}
              <div className="shrink-0 flex items-center justify-end border-t border-white/10 bg-[#251613] px-4 py-3 sm:px-6">
                <button
                  type="button"
                  onClick={() => setGuideOpen(false)}
                  className="rounded-full bg-[#e8c498] px-5 py-2 text-xs sm:text-sm font-semibold text-zinc-950 transition-colors hover:bg-[#F3C884] cursor-pointer"
                >
                  Понятно, вернуться к 3D-модели
                </button>
              </div>
            </div>
          </div>,
          (isFullscreen && workspaceRef.current) || document.body
        )}
    </div>
  );
}

export default VoiceAnatomyPage;
