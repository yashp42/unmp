import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';

interface Props {
  children?: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends Component<Props, State> {
  public override state: State = {
    hasError: false
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public override componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught React boundary error:', error, errorInfo);
  }

  public handleReset = () => {
    this.setState({ hasError: false, error: undefined });
    window.location.href = '/';
  };

  public override render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F4F0EA] text-[#111111] flex items-center justify-center p-6 font-display">
          <div className="max-w-md w-full bg-white border-2 border-[#111111] p-8 shadow-[8px_8px_0_0_#111111]">
            <div className="w-12 h-12 bg-[#FF1493] text-white flex items-center justify-center mb-6 border-2 border-[#111111] shadow-[2px_2px_0_0_#111111]">
              <AlertTriangle size={24} />
            </div>

            <span className="font-mono text-xs uppercase tracking-widest text-[#FF1493] font-bold block mb-2">
              ARCHIVE ANOMALY // RENDERING INTERRUPTED
            </span>

            <h1 className="text-2xl font-black mb-3 leading-tight">
              A temporary rift occurred in this lore universe.
            </h1>

            <p className="font-editorial text-[#555555] text-lg mb-6 leading-snug">
              {this.state.error?.message || 'An unexpected rendering error occurred while loading this view.'}
            </p>

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={this.handleReset}
                className="brutal-btn acid flex-1 justify-center"
              >
                <RefreshCw size={16} /> Reload Archive
              </button>
              <a
                href="/"
                className="brutal-btn invert flex-1 justify-center"
              >
                <Home size={16} /> Home
              </a>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
