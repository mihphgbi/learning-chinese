export type UserLevel = { id: number; code: string };

export type Profile = { id: string; displayName: string; level: UserLevel | null };
