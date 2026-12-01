import { Component, type ReactNode } from 'react';

export class ErrorBoundary extends Component<
  { children: ReactNode; fallback?: (error: Error, reset: () => void) => ReactNode },
  { error: Error | null }
> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  reset = () => this.setState({ error: null });

  render() {
    const { error } = this.state;
    if (!error) {
      return this.props.children;
    }
    if (this.props.fallback) {
      return this.props.fallback(error, this.reset);
    }
    return (
      <div className="m-6 rounded-lg border border-bad/40 bg-bad/5 p-4">
        <p className="font-medium text-bad">Something went wrong</p>
        <pre className="mt-2 font-mono text-xs whitespace-pre-wrap text-muted">{error.message}</pre>
        <button className="mt-3 text-sm text-accent hover:underline" onClick={this.reset}>
          Try again
        </button>
      </div>
    );
  }
}
