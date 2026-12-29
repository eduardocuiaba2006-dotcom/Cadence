export type WritableStorage = Pick<Storage, 'getItem' | 'setItem'>;

/** Raised when the device refuses to store data (usually because storage is full). */
export class StorageWriteError extends Error {
  constructor(cause: unknown) {
    super('Device storage is full or unavailable.', { cause });
    this.name = 'StorageWriteError';
  }
}

export function writeJson(storage: WritableStorage, key: string, value: unknown): void {
  try {
    storage.setItem(key, JSON.stringify(value));
  } catch (error) {
    throw new StorageWriteError(error);
  }
}
