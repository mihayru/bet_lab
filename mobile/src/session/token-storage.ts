import AsyncStorage from '@react-native-async-storage/async-storage';

// AsyncStorage lives in the app's data container on both platforms, so a launch with
// cleared app data (Maestro `clearState: true`) always starts logged out. The iOS Keychain
// (expo-secure-store) survives that and would need `clearKeychain` too. See README.
const TOKEN_KEY = 'betlab.token';

export function loadToken(): Promise<string | null> {
  return AsyncStorage.getItem(TOKEN_KEY);
}

export function saveToken(token: string): Promise<void> {
  return AsyncStorage.setItem(TOKEN_KEY, token);
}

export function clearToken(): Promise<void> {
  return AsyncStorage.removeItem(TOKEN_KEY);
}
