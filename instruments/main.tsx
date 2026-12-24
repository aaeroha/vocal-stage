import { useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { X } from 'lucide-react';
declare const INSTRUMENT: 'piano' | 'test' | 'anatomy';
const framed = window.parent !== window;

function notifyHost(action: 'close' | 'booking') {
  if (framed) {
    // The host checks both the sender Window and the action.
    window.parent.postMessage({ source: 'vocal-stage-instrument', action }, '*');
  } else {
    location.href = action === 'booking' ? './#booking' : './';
  }
}

const close = () => notifyHost('close');
document.body.dataset.instrument = INSTRUMENT;

async function mount() {
  const root = createRoot(document.getElementById('instrument-root')!);
  if (INSTRUMENT === 'piano') {
    const { VocalPiano } = await import('./components/VocalPiano');
    root.render(<VocalPiano standalone onExit={close} />);
  } else if (INSTRUMENT === 'test') {
    const { VoiceTestModal } = await import('./components/VoiceTestModal');
    root.render(<VoiceTestModal isOpen onClose={close} onOpenBooking={() => notifyHost('booking')} />);
  } else {
    const { VoiceAnatomyPage } = await import('./components/VoiceAnatomyPage/VoiceAnatomyPage');
    function Anatomy() {
      useEffect(() => {
        function escape(event: KeyboardEvent) {
          if (event.key === 'Escape' && !document.fullscreenElement && !document.querySelector('[aria-modal="true"]')) close();
        }
        window.addEventListener('keydown', escape);
        return () => window.removeEventListener('keydown', escape);
      }, []);

      return (
        <>
          <header className="anatomy-heading">
            <h1>3D-анатомия голоса</h1>
            <button type="button" className="studio-close" aria-label="Закрыть 3D-анатомию" onClick={close}>
              <X size={20} aria-hidden="true" />
            </button>
          </header>
          <VoiceAnatomyPage isDarkTheme />
        </>
      );
    }

    root.render(<Anatomy />);
  }
}

void mount();
