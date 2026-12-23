import { Component } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'An unexpected interface error occurred.',
    };
  }

  componentDidCatch(error, errorInfo) {
    if (import.meta.env.DEV) {
      console.error('CASE ZERO ErrorBoundary:', error, errorInfo);
    }
  }

  handleReload = () => {
    this.setState({ hasError: false, message: '' });
    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-obsidian px-4 py-12 text-dossier-text">
          <div className="dossier-card w-full max-w-md p-8 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-400">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <h1 className="mt-5 text-xl font-semibold">Workspace Interrupted</h1>
            <p className="mt-2 text-sm leading-relaxed text-dossier-muted">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="btn-primary mt-6 w-full justify-center text-xs"
            >
              <RotateCcw className="h-4 w-4" />
              Return to Command Center
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
