let accessToken: string | null = null;
const listeners = new Set<() => void>();

export function subscribeToAdmin(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export const getAdminToken = () => accessToken;

export function setAdminToken(value: string | null) {
  if (value === accessToken) return;
  accessToken = value;
  for (const listener of listeners) listener();
}
