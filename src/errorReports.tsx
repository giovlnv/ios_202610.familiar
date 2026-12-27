/** Error reports to Expo Observe, in the personal build only. Every error is scrubbed before it is reported or rethrown. */
import { Component, type ReactNode } from 'react';
import { requireOptionalNativeModule } from 'expo';
import { scrubError } from './scrubError';
import { isPersonal } from './variant';

type Rejections = { enablePromiseRejectionTracker?: (o: { allRejections: boolean; onUnhandled: (id: number, e: unknown) => void }) => void };

const observe: typeof import('expo-observe') | null =
  isPersonal && requireOptionalNativeModule('ExpoObserve') && requireOptionalNativeModule('ExpoAppMetrics')
    ? // eslint-disable-next-line @typescript-eslint/no-require-imports
      require('expo-observe')
    : null;

function report(e: Error, source: 'global' | 'errorBoundary', isFatal: boolean) {
  try {
    observe?.AppMetrics.reportError({ source, type: e.name, message: e.message, stacktrace: e.stack, isFatal });
  } catch {}
}

if (observe && !__DEV__) {
  const next = ErrorUtils.getGlobalHandler();
  ErrorUtils.setGlobalHandler((e, isFatal) => next(scrubError(e), isFatal));
  (globalThis as { HermesInternal?: Rejections }).HermesInternal?.enablePromiseRejectionTracker?.({
    allRejections: true,
    onUnhandled: (_, e) => report(scrubError(e), 'global', false),
  });
}

let reported = false;

/** React sends render errors past the global handler, so they are caught here, reported, and thrown on. */
export class ErrorReports extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null };

  static getDerivedStateFromError(e: unknown) {
    if (!observe || __DEV__) return { error: e };
    const error = scrubError(e);
    if (!reported) report(error, 'errorBoundary', true); // React renders twice before giving up
    reported = true;
    return { error };
  }

  render() {
    if (this.state.error) throw this.state.error;
    return this.props.children;
  }
}
