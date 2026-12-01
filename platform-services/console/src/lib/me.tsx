import { createContext, useContext } from 'react';

export interface MeValue {
  username: string | null;
  scopes: ReadonlySet<string>;
}

export const MeContext = createContext<MeValue>({ username: null, scopes: new Set() });

export const useCan = (scope: string) => useContext(MeContext).scopes.has(scope);

export const useMe = () => useContext(MeContext);
