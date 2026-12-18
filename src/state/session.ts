import { create } from 'zustand';
import type { Reader } from '../adapters/contracts';
import { adapters } from '../adapters';
import { translate } from '../i18n';

interface SessionState {
  reader: Reader | null;
  status: 'idle' | 'loading' | 'ready' | 'error';
  error: string | null;
  restore(): Promise<void>;
  enterAsGuest(): Promise<void>;
  enterDemoAccount(displayName?: string): Promise<void>;
  signOut(): Promise<void>;
}

export const useSession = create<SessionState>()((set) => {
  const run = async (fn: () => Promise<Reader | null>) => {
    set({ status: 'loading', error: null });
    try { set({ reader: await fn(), status: 'ready' }); }
    catch (e) { set({ status: 'error', error: e instanceof Error ? e.message : translate('Something went wrong') }); }
  };
  return {
    reader: null,
    status: 'idle',
    error: null,
    restore: () => run(() => adapters.auth.current()),
    enterAsGuest: () => run(() => adapters.auth.enterAsGuest()),
    enterDemoAccount: (name) => run(() => adapters.auth.enterDemoAccount(name)),
    signOut: async () => { await adapters.auth.signOut(); set({ reader: null, status: 'ready' }); },
  };
});
