import { NativeEventEmitter, NativeModules, Platform } from 'react-native';

export const LOCAL_VIDEO_CALL_MODULE = 'LocalVideoCall';

export async function getLocalIpAddress(): Promise<string | null> {
  if (Platform.OS !== 'android') return null;
  return NativeModules[LOCAL_VIDEO_CALL_MODULE]?.getLocalIpAddress?.() ?? null;
}

export const nativeCallEvents =
  Platform.OS === 'android' && NativeModules[LOCAL_VIDEO_CALL_MODULE]
    ? new NativeEventEmitter(NativeModules[LOCAL_VIDEO_CALL_MODULE])
    : { addListener: () => ({ remove: () => undefined }) };

export function setSpeakerphone(enabled: boolean) {
  if (Platform.OS === 'android') {
    NativeModules[LOCAL_VIDEO_CALL_MODULE]?.setSpeakerphone?.(enabled);
  }
}

export function restoreAudioRoute() {
  if (Platform.OS === 'android') {
    NativeModules[LOCAL_VIDEO_CALL_MODULE]?.restoreAudioRoute?.();
  }
}

export function acquireDiscoveryLock() {
  if (Platform.OS === 'android') {
    NativeModules[LOCAL_VIDEO_CALL_MODULE]?.acquireDiscoveryLock?.();
  }
}

export function releaseDiscoveryLock() {
  if (Platform.OS === 'android') {
    NativeModules[LOCAL_VIDEO_CALL_MODULE]?.releaseDiscoveryLock?.();
  }
}
