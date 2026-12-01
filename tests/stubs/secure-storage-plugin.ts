export const SecureStoragePlugin = {
  set: async (_options: { key: string; value: string }): Promise<void> => {},
  get: async (_options: { key: string }): Promise<{ value: string | null }> => ({ value: null }),
  remove: async (_options: { key: string }): Promise<void> => {},
  keys: async (): Promise<{ keys: string[] }> => ({ keys: [] })
}
