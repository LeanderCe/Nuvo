import { Component, type ReactNode } from 'react';

/** If a screen crashes, show what happened and a way back, never a white page. The error also goes to the laptop terminal. */
export function reportError(message: string, stack?: string) {
  try {
    fetch('/api/client-error', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ message, stack, url: location.href, ua: navigator.userAgent }),
    }).catch(() => {});
  } catch { /* offline */ }
}

export class Crash extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) { return { error }; }
  componentDidCatch(error: Error) { reportError(error.message, error.stack); }
  render() {
    if (!this.state.error) return this.props.children;
    const restart = () => {
      try { sessionStorage.clear(); } catch { /* private mode */ }
      location.reload();
    };
    return (
      <div className="shell"><div className="center">
        <h1>Something went wrong on this screen.</h1>
        <p className="lead">Tap below to start this iPad again. Answers so far are saved under the code.</p>
        <button className="btn primary xl" onClick={restart}>Start again</button>
        <p className="tiny muted" style={{ marginTop: 24 }}>For the team: {this.state.error.message}</p>
      </div></div>
    );
  }
}

window.addEventListener('error', (e) => reportError(e.message, e.error?.stack));
window.addEventListener('unhandledrejection', (e) => reportError(String((e as PromiseRejectionEvent).reason)));
