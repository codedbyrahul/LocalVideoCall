import { NativeModules, Platform } from 'react-native';

export const LOCAL_VIDEO_CALL_MODULE = 'LocalVideoCall';

export function setSpeakerphone(enabled: boolean) {
  if (Platform.OS === 'android') {
    NativeModules[LOCAL_VIDEO_CALL_MODULE]?.setSpeakerphone(enabled);
  }
}
