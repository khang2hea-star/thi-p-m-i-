import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: unknown) {
    console.error('App error boundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#f6e9f0] p-6 text-center text-[#4a2243]">
          <div className="max-w-sm rounded-2xl bg-white/95 p-6 border border-[#ebd1df] shadow-lg space-y-3">
            <h1 className="font-display text-xl font-bold">Ối, trang gặp chút trục trặc</h1>
            <p className="text-sm text-[#6b3c60]">
              Bạn bấm tải lại trang giúp mình nha!
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-[42px] rounded-lg bg-[#56284c] px-5 text-sm font-semibold text-white cursor-pointer"
            >
              Tải lại trang
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
