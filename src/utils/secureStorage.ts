/**
 * Quickcrate Express — Secure Storage (react-native-keychain)
 *
 * Uses Android Keystore (hardware-backed on supported devices) and
 * iOS Secure Enclave/Keychain. All tokens are stored per-service so
 * each key has its own Keychain entry and can be cleared independently.
 *
 * Why Keychain over AsyncStorage?
 * → AsyncStorage is plaintext on disk. Keychain is encrypted at the OS level.
 */

import * as Keychain from 'react-native-keychain';

export type SecureKey = 'accessToken' | 'refreshToken' | 'userProfile';

const SERVICE_PREFIX = 'com.quickcrate.mobile';

const serviceFor = (key: SecureKey): string => `${SERVICE_PREFIX}.${key}`;

// ─────────────────────────────────────────────────────────────

/**
 * Store a value securely.
 * Username is the key name; password is the actual value.
 */
export const setSecureItem = async (
  key: SecureKey,
  value: string,
): Promise<void> => {
  try {
    await Keychain.setGenericPassword(key, value, {
      service: serviceFor(key),
      accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    });
  } catch (error) {
    console.error(`[SecureStorage] ❌ set "${key}" failed:`, error);
    throw error;
  }
};

/**
 * Retrieve a stored value. Returns null if not found.
 */
export const getSecureItem = async (
  key: SecureKey,
): Promise<string | null> => {
  try {
    const result = await Keychain.getGenericPassword({
      service: serviceFor(key),
    });
    return result ? result.password : null;
  } catch (error) {
    console.error(`[SecureStorage] ❌ get "${key}" failed:`, error);
    return null;
  }
};

/**
 * Delete a single stored value.
 */
export const deleteSecureItem = async (key: SecureKey): Promise<void> => {
  try {
    await Keychain.resetGenericPassword({ service: serviceFor(key) });
  } catch (error) {
    console.error(`[SecureStorage] ❌ delete "${key}" failed:`, error);
  }
};

/**
 * Wipe all app tokens (used on logout or token refresh failure).
 */
export const clearAllSecureItems = async (): Promise<void> => {
  const keys: SecureKey[] = ['accessToken', 'refreshToken', 'userProfile'];
  await Promise.all(keys.map(deleteSecureItem));
};
