import * as SecureStore from 'expo-secure-store';

/** Native (iOS, Android): the session lives in the device's secure store (spec section 1). */
const KEY = 'worgit.session';

export const sessionStorageAdapter = {
  /** Native storage is asynchronous, so there is nothing to read synchronously at start-up. */
  readNow(): string | null {
    return null;
  },
  read(): Promise<string | null> {
    return SecureStore.getItemAsync(KEY);
  },
  write(value: string): Promise<void> {
    return SecureStore.setItemAsync(KEY, value);
  },
  clear(): Promise<void> {
    return SecureStore.deleteItemAsync(KEY);
  },
};
