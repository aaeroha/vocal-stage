import { useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { X } from 'lucide-react';
import { VocalPiano } from './components/VocalPiano';
import { VoiceTestModal } from './components/VoiceTestModal';
import { VoiceAnatomyPage } from './components/VoiceAnatomyPage/VoiceAnatomyPage';

const instrument = location.hash.slice(1) || window.name.replace('vocal-stage-', '');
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
document.body.dataset.instrument = instrument;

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
        <button type="button" aria-label="Закрыть 3D-анатомию" onClick={close}>
          <X size={20} aria-hidden="true" />
        </button>
      </header>
      <VoiceAnatomyPage isDarkTheme />
    </>
  );
}

const view = instrument === 'piano' ? <VocalPiano standalone onExit={close} />
  : instrument === 'test' ? <VoiceTestModal isOpen onClose={close} onOpenBooking={() => notifyHost('booking')} />
  : <Anatomy />;

createRoot(document.getElementById('instrument-root')!).render(view);
