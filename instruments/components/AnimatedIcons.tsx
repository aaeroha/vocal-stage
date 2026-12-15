import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement>;

/**
 * Teaching Philosophy (Обо мне): radiant heart-note emblem with subtle heartbeat arc.
 */
export function AnimPhilosophyIcon({ className = 'h-4 w-4', ...props }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true" {...props}>
      <path
        d="M12 20.5s-6.8-4.3-8.6-8.4C1.9 8.7 4 5.2 7.5 5.2c1.9 0 3.5 1 4.5 2.5 1-1.5 2.6-2.5 4.5-2.5 3.5 0 5.6 3.5 4.1 6.9-1.8 4.1-8.6 8.4-8.6 8.4Z"
        fill="currentColor"
        fillOpacity="0.16"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M7.5 12.2h2.1l1.3-2.6 2 5 1.4-2.4h2.2"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="animate-icon-pulse origin-center"
      />
    </svg>
  );
}

/**
 * Vocal Lessons Flow (Занятия): progressive steps / beamed melody crescendo.
 */
export function AnimLessonsIcon({ className = 'h-4 w-4', ...props }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true" {...props}>
      <rect x="3" y="13.5" width="4" height="6.5" rx="1.2" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.7" />
      <rect x="10" y="9" width="4" height="11" rx="1.2" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.7" />
      <rect x="17" y="4" width="4" height="16" rx="1.2" fill="currentColor" fillOpacity="0.3" stroke="currentColor" strokeWidth="1.7" className="animate-icon-breathe origin-bottom" />
    </svg>
  );
}

/**
 * Interactive Studio Hub (Интерактив): orbiting acoustic spark & dynamic spectrum bars.
 */
export function AnimInteractiveIcon({ className = 'h-4 w-4', ...props }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true" {...props}>
      <circle
        cx="12"
        cy="12"
        r="9"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeDasharray="16 6"
        className="animate-icon-orbit origin-center"
      />
      <path
        d="M8.5 14V10M12 16V8M15.5 14V10"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        className="animate-icon-pulse origin-center"
      />
    </svg>
  );
}

/**
 * Information Dropdown (Информация): warm guide compass & handbook star.
 */
export function AnimInfoIcon({ className = 'h-4 w-4', ...props }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true" {...props}>
      <circle cx="12" cy="12" r="9" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="1.75" />
      <polygon
        points="15.4 8.6 13.6 13.6 8.6 15.4 10.4 10.4"
        fill="currentColor"
        fillOpacity="0.32"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
        className="animate-icon-sway origin-center"
      />
    </svg>
  );
}

/**
 * Primary Booking CTA Icon: dual-tone animated calendar with live check star.
 */
export function AnimBookingCalendarIcon({ className = 'h-4 w-4', ...props }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true" {...props}>
      <rect x="3.5" y="5" width="17" height="15.5" rx="3" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="1.8" />
      <path d="M8 3.2v3.2M16 3.2v3.2M4 9.6h16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path
        d="M9 14.8l2 2 4.2-4.2"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="animate-icon-pulse origin-center"
      />
    </svg>
  );
}

/**
 * 3D Vocal Anatomy Icon: isometric wireframe resonator cube with glowing core sphere.
 */
export function AnimAnatomy3DIcon({ className = 'h-5 w-5', ...props }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true" {...props}>
      <path
        d="M12 2.8l7.5 4.3v9.8L12 21.2l-7.5-4.3V7.1L12 2.8Z"
        fill="currentColor"
        fillOpacity="0.12"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path d="M4.8 7.3L12 11.5l7.2-4.2M12 11.5v9.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity="0.7" />
      <circle cx="12" cy="11.5" r="2.6" fill="currentColor" className="animate-icon-pulse origin-center" />
    </svg>
  );
}

/**
 * Interactive Vocal Piano Icon: 3 white + 2 black piano keys with active middle key pulse.
 */
export function AnimPianoKeysIcon({ className = 'h-5 w-5', ...props }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true" {...props}>
      <rect x="3" y="4.5" width="18" height="15" rx="2.5" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.75" />
      <path d="M9 12.5v7M15 12.5v7" stroke="currentColor" strokeWidth="1.4" opacity="0.65" />
      <rect x="7" y="4.5" width="3.3" height="8.5" rx="0.9" fill="currentColor" className="animate-icon-bounce origin-top" />
      <rect x="13.7" y="4.5" width="3.3" height="8.5" rx="0.9" fill="currentColor" />
    </svg>
  );
}

/**
 * Voice Range & Timbre Test Icon: studio microphone capsule with expanding acoustic rings.
 */
export function AnimVoiceMicTestIcon({ className = 'h-5 w-5', ...props }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true" {...props}>
      <rect x="9" y="3.5" width="6" height="10" rx="3" fill="currentColor" fillOpacity="0.24" stroke="currentColor" strokeWidth="1.8" />
      <path d="M6 11a6 6 0 0 0 12 0M12 17v3.5M9 20.5h6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path
        d="M3.5 8.5c-.6 1.5-.6 3.5 0 5M20.5 8.5c.6 1.5.6 3.5 0 5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        className="animate-icon-pulse origin-center"
      />
    </svg>
  );
}

/**
 * Physiology & Fonopedia (About card 1): breathing anatomical lungs + heart beat.
 */
export function AnimFonopediaLungsIcon({ className = 'h-6 w-6', ...props }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true" {...props}>
      <path d="M12 4v6M12 10l-2.5 2M12 10l2.5 2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <g className="animate-icon-breathe origin-center">
        <path
          d="M10.2 10.5C7.6 10.2 4.5 12.2 4 16c-.3 2.1.8 3.6 2.8 3.6 2 0 3.4-1.3 3.4-3.4v-5.7Z"
          fill="currentColor"
          fillOpacity="0.2"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
        <path
          d="M13.8 10.5c2.6-.3 5.7 1.7 6.2 5.5.3 2.1-.8 3.6-2.8 3.6-2 0-3.4-1.3-3.4-3.4v-5.7Z"
          fill="currentColor"
          fillOpacity="0.2"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}

/**
 * Vocal Mechanics & Resonance (About card 2): acoustic tuning fork with vibrating sound rings.
 */
export function AnimVocalTuningForkIcon({ className = 'h-6 w-6', ...props }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true" {...props}>
      <g className="animate-icon-sway origin-bottom">
        <path d="M8.5 3.5v7.2a3.5 3.5 0 0 0 7 0V3.5M12 14.2V21" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
        <circle cx="12" cy="20.5" r="1.4" fill="currentColor" />
      </g>
      <path
        d="M5 5.5c-.8 1.5-.8 3.5 0 5M19 5.5c.8 1.5.8 3.5 0 5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        className="animate-icon-pulse origin-center"
      />
    </svg>
  );
}

/**
 * Confident Stage Performance (About card 3 & Formats step 4): stage spotlight shining onto artist star.
 */
export function AnimStageSpotlightIcon({ className = 'h-6 w-6', ...props }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true" {...props}>
      <path
        d="M5 4l14 14H5V4Z"
        fill="currentColor"
        fillOpacity="0.14"
      />
      <rect x="3.5" y="3" width="4.5" height="3" rx="1" transform="rotate(-35 3.5 3)" fill="currentColor" />
      <path
        d="M14.5 11.5l1.1 2.4 2.6.3-1.9 1.8.5 2.5-2.3-1.2-2.3 1.2.5-2.5-1.9-1.8 2.6-.3 1.1-2.4Z"
        fill="currentColor"
        fillOpacity="0.28"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
        className="animate-icon-pulse origin-center"
      />
    </svg>
  );
}

/**
 * Step 1: Flowing Breath & Relaxation (Formats): layered smooth diaphragm air waves.
 */
export function AnimBreathFlowIcon({ className = 'h-5 w-5', ...props }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true" {...props}>
      <g className="animate-icon-breathe origin-left">
        <path d="M3 8.5h11.5a2.5 2.5 0 1 0-2.5-2.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M3 12.5h15.5a2.5 2.5 0 1 1-2.5 2.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M5 16.5h7.5a2 2 0 1 1-2 2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" opacity="0.8" />
      </g>
    </svg>
  );
}

/**
 * Step 2: Vocal Tuning & Harmonics (Formats): dynamic 4-band harmonic wave meter.
 */
export function AnimHarmonicMeterIcon({ className = 'h-5 w-5', ...props }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true" {...props}>
      <path
        d="M4 14v-4M8 17V7M12 19V5M16 16V8M20 14v-4"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        className="animate-icon-pulse origin-center"
      />
    </svg>
  );
}

/**
 * Step 3: Repertoire & Melodies (Formats): double eighth notes with musical sparkle.
 */
export function AnimMelodyNoteIcon({ className = 'h-5 w-5', ...props }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true" {...props}>
      <g className="animate-icon-bounce origin-bottom">
        <path d="M9 17.5V6.8l10-2V15.5" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M9 10.5l10-2" stroke="currentColor" strokeWidth="1.5" opacity="0.7" />
        <circle cx="6.5" cy="17.5" r="2.5" fill="currentColor" fillOpacity="0.25" stroke="currentColor" strokeWidth="1.75" />
        <circle cx="16.5" cy="15.5" r="2.5" fill="currentColor" fillOpacity="0.25" stroke="currentColor" strokeWidth="1.75" />
      </g>
    </svg>
  );
}

/**
 * Step 4: Studio Condenser Microphone on Stand (Formats): distinct studio vocal condenser icon.
 */
export function AnimStudioCondenserIcon({ className = 'h-5 w-5', ...props }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true" {...props}>
      <rect x="8.5" y="4" width="7" height="10" rx="3.5" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.8" />
      <path d="M8.5 9h7M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3M8.5 21h7" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
      <circle cx="19" cy="5.5" r="1.4" fill="currentColor" className="animate-icon-pulse origin-center" />
    </svg>
  );
}

/**
 * Diploma & Academic Excellence: rosette seal with animated shimmer ribbon.
 */
export function AnimDiplomaSealIcon({ className = 'h-4 w-4', ...props }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true" {...props}>
      <circle cx="12" cy="9.5" r="5.5" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.75" />
      <path d="M9 14.3L7.5 20.5 12 18.2l4.5 2.3L15 14.3" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="12" cy="9.5" r="1.6" fill="currentColor" className="animate-icon-pulse origin-center" />
    </svg>
  );
}

/**
 * Student Reviews: warm quote bubble with twinkling rating star.
 */
export function AnimReviewsStarIcon({ className = 'h-4 w-4', ...props }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true" {...props}>
      <path
        d="M4.5 6.5A2.5 2.5 0 0 1 7 4h10a2.5 2.5 0 0 1 2.5 2.5v8A2.5 2.5 0 0 1 17 17H9l-4.5 3.5V6.5Z"
        fill="currentColor"
        fillOpacity="0.16"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path
        d="M12 7.3l.9 1.9 2.1.3-1.5 1.5.3 2.1-1.8-1-1.8 1 .3-2.1L9 9.5l2.1-.3.9-1.9Z"
        fill="currentColor"
        className="animate-icon-pulse origin-center"
      />
    </svg>
  );
}

/**
 * FAQ Guide Beacon: soft circular badge with lively question mark.
 */
export function AnimFaqQuestionIcon({ className = 'h-4 w-4', ...props }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true" {...props}>
      <circle cx="12" cy="12" r="9" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="1.75" />
      <path
        d="M9.7 9.3a2.4 2.4 0 0 1 4.6.8c0 1.6-2.3 2-2.3 3.4"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        className="animate-icon-sway origin-center"
      />
      <circle cx="12" cy="17" r="1" fill="currentColor" />
    </svg>
  );
}

/**
 * Studio Map Location Pin: pin with pulsing core beacon.
 */
export function AnimStudioPinIcon({ className = 'h-4 w-4', ...props }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true" {...props}>
      <path
        d="M12 21s6.5-5.6 6.5-11a6.5 6.5 0 1 0-13 0c0 5.4 6.5 11 6.5 11Z"
        fill="currentColor"
        fillOpacity="0.16"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="10" r="2.2" fill="currentColor" className="animate-icon-pulse origin-center" />
    </svg>
  );
}
