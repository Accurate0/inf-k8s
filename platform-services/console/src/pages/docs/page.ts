import { RequestError } from '@/relay';

export const PAGE_STATUSES = ['ACTIVE', 'OUTDATED', 'OBSOLETE'] as const;

export type PageStatus = (typeof PAGE_STATUSES)[number];

export const PAGE_STATUS_LABEL: Record<string, string> = {
  ACTIVE: 'Active',
  OUTDATED: 'Outdated',
  OBSOLETE: 'Obsolete',
};

export const pagePath = (path: string, rest = '') => `/pages/${path}${rest}`;

export const draftKey = (id: string) => `page-draft:${id}`;

export interface Draft {
  base: number;
  title: string;
  body: string;
  savedAt: string;
}

export function readDraft(id: string): Draft | null {
  try {
    const raw = localStorage.getItem(draftKey(id));
    return raw ? (JSON.parse(raw) as Draft) : null;
  } catch {
    return null;
  }
}

export const isConflict = (error: unknown) =>
  (error instanceof RequestError && error.codes.includes('CONFLICT')) ||
  (error instanceof Error && /^CONFLICT:|now at version \d+/m.test(error.message));
