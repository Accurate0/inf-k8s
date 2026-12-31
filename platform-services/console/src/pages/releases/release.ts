export const releaseId = (id: string) => id.replace(/^tasks:release:/, '');

export const releasePath = (id: string, app?: string | null) =>
  `/releases/${releaseId(id)}${app ? `?app=${encodeURIComponent(app)}` : ''}`;
