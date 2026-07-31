import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Info, AlertTriangle, X, Radio } from 'lucide-react';

export type SignalType = 'info' | 'success' | 'error' | 'warning';

export interface SignalAction {
  label: string;
  onClick: () => void;
}

export interface SignalMessage {
  id: string;
  code: string;
  message: string;
  type: SignalType;
  timestamp: string;
  action?: SignalAction;
}

interface SignalContextType {
  showSignal: (message: string, type?: SignalType, action?: SignalAction) => void;
  showToast: (message: string, type?: SignalType, action?: SignalAction) => void;
  showError: (message: string) => void;
  showSuccess: (message: string) => void;
}

const SignalContext = createContext<SignalContextType | undefined>(undefined);

export const ToastProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [signals, setSignals] = useState<SignalMessage[]>([]);

  const showSignal = useCallback((message: string, type: SignalType = 'info', action?: SignalAction) => {
    const id = Math.random().toString(36).substring(2, 9);
    const code = `SIG-${Math.floor(1000 + Math.random() * 9000)}`;
    const timestamp = new Date().toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });

    setSignals((prev) => [...prev, { id, code, message, type, timestamp, action }]);

    // Auto dismiss after 4.5s
    setTimeout(() => {
      setSignals((prev) => prev.filter((s) => s.id !== id));
    }, 4500);
  }, []);

  const showError = useCallback((message: string) => {
    showSignal(message, 'error');
  }, [showSignal]);

  const showSuccess = useCallback((message: string) => {
    showSignal(message, 'success');
  }, [showSignal]);

  const removeSignal = (id: string) => {
    setSignals((prev) => prev.filter((s) => s.id !== id));
  };

  return (
    <SignalContext.Provider
      value={{
        showSignal,
        showToast: showSignal,
        showError,
        showSuccess
      }}
    >
      {children}
      {/* Centralized Signals Feed Overlay */}
      <div
        aria-live="polite"
        className="fixed bottom-6 right-6 z-[9999] flex flex-col gap-3 max-w-md w-full pointer-events-none px-4"
      >
        {signals.map((sig) => {
          let bgClass = 'bg-[#111111] text-[#F4F0EA] border-2 border-[#111111]';
          let tagBg = 'bg-[#0055FF] text-white';
          let tagText = 'SIGNAL // INFO';
          let icon = <Info size={15} className="text-[#CCFF00] shrink-0" />;

          if (sig.type === 'success') {
            bgClass = 'bg-[#CCFF00] text-[#111111] border-2 border-[#111111]';
            tagBg = 'bg-[#111111] text-white';
            tagText = 'SYSTEM // OK';
            icon = <CheckCircle2 size={15} className="text-[#111111] shrink-0" />;
          } else if (sig.type === 'error') {
            bgClass = 'bg-[#FF1493] text-white border-2 border-[#111111]';
            tagBg = 'bg-[#111111] text-white';
            tagText = 'TRANSMISSION // ERROR';
            icon = <AlertCircle size={15} className="text-white shrink-0" />;
          } else if (sig.type === 'warning') {
            bgClass = 'bg-[#FFD479] text-[#111111] border-2 border-[#111111]';
            tagBg = 'bg-[#111111] text-white';
            tagText = 'SYSTEM // VERIFY';
            icon = <AlertTriangle size={15} className="text-[#111111] shrink-0" />;
          }

          return (
            <div
              key={sig.id}
              className={`pointer-events-auto p-3.5 brutal-shadow flex flex-col gap-2 font-mono text-xs animate-in slide-in-from-bottom-3 duration-200 ${bgClass}`}
            >
              {/* Header Meta Bar */}
              <div className="flex items-center justify-between gap-2 border-b border-black/20 pb-2">
                <div className="flex items-center gap-2">
                  <span className={`px-1.5 py-0.5 font-bold uppercase text-[9px] tracking-wider ${tagBg}`}>
                    {tagText}
                  </span>
                  <span className="text-[10px] opacity-75 font-mono">
                    {sig.code} • {sig.timestamp}
                  </span>
                </div>
                <button
                  onClick={() => removeSignal(sig.id)}
                  className="p-1 hover:opacity-75 transition-opacity shrink-0"
                  title="Dismiss Signal"
                >
                  <X size={13} />
                </button>
              </div>

              {/* Body message & icon */}
              <div className="flex items-start justify-between gap-3 pt-0.5">
                <div className="flex items-start gap-2.5 font-bold flex-1">
                  <div className="mt-0.5">{icon}</div>
                  <span className="leading-snug text-xs">{sig.message}</span>
                </div>

                {sig.action && (
                  <button
                    onClick={() => {
                      sig.action?.onClick();
                      removeSignal(sig.id);
                    }}
                    className="px-2.5 py-1 bg-[#111111] text-white hover:bg-neutral-800 font-bold uppercase text-[10px] tracking-wider shrink-0 transition-colors border border-black brutal-shadow"
                  >
                    {sig.action.label}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </SignalContext.Provider>
  );
};

export const useSignal = (): SignalContextType => {
  const context = useContext(SignalContext);
  if (!context) {
    throw new Error('useSignal must be used within a ToastProvider');
  }
  return context;
};

export const useToast = useSignal;

