export type LearnerData<T> = { data: T | null; status: number };
export type LoadLearnerData<T> = (signal: AbortSignal) => Promise<LearnerData<T>>;
