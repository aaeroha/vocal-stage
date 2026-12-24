import { Component, useEffect, type ReactNode } from 'react';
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

function reportStatus(status:'ready'|'error') {
  const report=(window as Window & { vocalStageToolStatus?:(value:string)=>void }).vocalStageToolStatus;
  if(report)report(status);
  else {
    document.body.dataset.instrumentStatus=status;
    if(framed)window.parent.postMessage({source:'vocal-stage-instrument',action:status},'*');
  }
}
class InstrumentBoundary extends Component<{children:ReactNode},{failed:boolean}> {
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true};}
  componentDidCatch(error:unknown){console.error(error);reportStatus('error');}
  render(){return this.state.failed?null:this.props.children;}
}
function Mounted({children}:{children:ReactNode}) {
  useEffect(()=>{
    const frame=requestAnimationFrame(()=>reportStatus('ready'));
    return ()=>cancelAnimationFrame(frame);
  },[]);
  return children;
}

async function mount() {
  const root = createRoot(document.getElementById('instrument-root')!);
  const render=(content:ReactNode)=>root.render(<InstrumentBoundary><Mounted>{content}</Mounted></InstrumentBoundary>);
  if (INSTRUMENT === 'piano') {
    const { VocalPiano } = await import('./components/VocalPiano');
    render(<VocalPiano standalone onExit={close} />);
  } else if (INSTRUMENT === 'test') {
    const { VoiceTestModal } = await import('./components/VoiceTestModal');
    render(<VoiceTestModal isOpen onClose={close} onOpenBooking={() => notifyHost('booking')} />);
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

    render(<Anatomy />);
  }
}

void mount().catch(error=>{console.error(error);reportStatus('error');});
