import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Component, ErrorInfo, ReactNode } from 'react';
import { Button } from '@/components/ui/button';

interface AppErrorBoundaryProps {
  children: ReactNode;
  fallbackTitle?: string;
}

interface AppErrorBoundaryState {
  hasError: boolean;
  message: string | null;
}

/**
 * Top-level error boundary preventing blank white-screen crashes on unexpected
 * React render exceptions and offering immediate recovery actions.
 */
export class AppErrorBoundary extends Component<
  AppErrorBoundaryProps,
  AppErrorBoundaryState
> {
  state: AppErrorBoundaryState = {
    hasError: false,
    message: null,
  };

  static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    if (import.meta.env.DEV) {
      // eslint-disable-next-line no-console
      console.error('TaskTrack render error:', error, info.componentStack);
    }
  }

  handleReset = () => {
    this.setState({ hasError: false, message: null });
  };

  handleGoDashboard = () => {
    this.setState({ hasError: false, message: null });
    window.location.assign('/');
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div
        role="alert"
        className="flex min-h-screen items-center justify-center bg-background p-6 text-foreground"
      >
        <div className="w-full max-w-md space-y-4 rounded-xl border bg-card p-6 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-lg font-semibold text-slate-900">
              {this.props.fallbackTitle ?? 'Something went wrong'}
            </h1>
            <p className="text-sm text-muted-foreground">
              {this.state.message}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
            <Button
              type="button"
              size="sm"
              onClick={this.handleReset}
              className="gap-1.5"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Try again</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={this.handleGoDashboard}
            >
              Return to Dashboard
            </Button>
          </div>
        </div>
      </div>
    );
  }
}
