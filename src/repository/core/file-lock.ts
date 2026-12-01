const fileLocks = new Map<string, Promise<unknown>>();

export async function withFileLock<T>(path: string, fn: () => Promise<T>): Promise<T> {
  const existing = fileLocks.get(path);
  const promise = (async () => {
    if (existing) await existing;
    return fn();
  })();
  fileLocks.set(path, promise as unknown as Promise<unknown>);
  try {
    return await promise;
  } finally {
    if (fileLocks.get(path) === promise) {
      fileLocks.delete(path);
    }
  }
}
