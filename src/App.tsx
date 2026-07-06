import { useEffect, useState } from 'react';
import { AdminView } from './components/AdminView';
import { PresenterView } from './components/PresenterView';
import { ThemeProvider } from './components/ThemeProvider';
import { QuizState } from './types';
import { socket } from './socket';
import { Button } from './components/ui/button';
import { MonitorPlay, ShieldAlert } from 'lucide-react';

export default function App() {
  const [state, setState] = useState<QuizState | null>(null);
  const [route, setRoute] = useState<string>(window.location.pathname);

  useEffect(() => {
    const handlePopState = () => setRoute(window.location.pathname);
    window.addEventListener('popstate', handlePopState);
    
    socket.on('stateUpdate', (newState: QuizState) => {
      setState(newState);
    });

    return () => {
      window.removeEventListener('popstate', handlePopState);
      socket.off('stateUpdate');
    };
  }, []);

  const navigate = (path: string) => {
    window.history.pushState({}, '', path);
    setRoute(path);
  };

  if (!state) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0F0A1F] text-slate-100">
        <div className="animate-pulse flex flex-col items-center">
          <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mb-4" />
          <p className="text-xl font-medium text-slate-400 uppercase tracking-widest text-sm">Connecting to Quiz Server...</p>
        </div>
      </div>
    );
  }

  const renderContent = () => {
    if (route === '/admin') {
      return <AdminView state={state} />;
    }
    
    if (route === '/presenter') {
      return <PresenterView state={state} />;
    }

    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-[#0F0A1F] text-slate-100">
        <div className="max-w-2xl w-full text-center space-y-8">
          <div className="space-y-4">
            <h1 className="text-6xl font-black tracking-tight text-white italic">QUIZ<span className="text-purple-400">SYNC</span> PRO</h1>
            <p className="text-xl text-slate-400 font-bold uppercase tracking-widest text-sm mt-4">Select your view to continue</p>
          </div>
          
          <div className="grid sm:grid-cols-2 gap-6 mt-12">
            <Button 
              onClick={() => navigate('/admin')}
              className="h-48 flex flex-col gap-4 text-xl rounded-3xl hover:scale-105 transition-transform bg-[#161030] hover:bg-[#1a103d] border border-purple-500/30 text-white shadow-[0_0_30px_rgba(147,51,234,0.15)]"
              variant="outline"
            >
              <ShieldAlert className="w-16 h-16 text-purple-400" />
              <span className="font-bold tracking-widest uppercase text-sm">Admin Control</span>
            </Button>
            
            <a 
              href="/presenter"
              target="_blank"
              rel="noopener noreferrer"
              className="h-48 flex flex-col gap-4 text-xl rounded-3xl hover:scale-105 transition-transform bg-[#161030] hover:bg-[#1a103d] border border-purple-500/30 text-white shadow-[0_0_30px_rgba(147,51,234,0.15)] items-center justify-center font-bold tracking-widest uppercase text-sm"
            >
              <MonitorPlay className="w-16 h-16 text-emerald-400" />
              <span>Presenter Screen</span>
            </a>
          </div>
        </div>
      </div>
    );
  };

  return (
    <ThemeProvider defaultTheme="dark" storageKey="quiz-theme">
      {renderContent()}
    </ThemeProvider>
  );
}
