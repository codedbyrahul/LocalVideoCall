import React from 'react';
import {
  Alert,
  PermissionsAndroid,
  Platform,
  Pressable,
  Text,
  View,
} from 'react-native';
import { RTCView } from 'react-native-webrtc';
import { CallControl } from '../components/Common';
import { SIGNALING_PORT } from '../config/network';
import { useHostBeacon } from '../services/discovery';
import { usePeerCall } from '../services/webrtc';
import { setSpeakerphone } from '../native';
import { CallRole } from '../types/call';
import { styles as s } from '../theme/styles';

export function CallScreen({
  role,
  hostIp,
  room,
  mic,
  camera,
  speaker,
  setMic,
  setCamera,
  setSpeaker,
  onEnd,
}: {
  role: CallRole;
  hostIp: string;
  room: string;
  mic: boolean;
  camera: boolean;
  speaker: boolean;
  setMic: (value: boolean) => void;
  setCamera: (value: boolean) => void;
  setSpeaker: (value: boolean) => void;
  onEnd: () => void;
}) {
  const [frontCamera, setFrontCamera] = React.useState(true);
  const {
    localStream,
    remoteStream,
    status,
    error,
    signalingReady,
    start,
    stop,
  } = usePeerCall(role, hostIp);
  useHostBeacon(role === 'host' && signalingReady, room, SIGNALING_PORT);
  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        if (Platform.OS === 'android') {
          const permissions = await PermissionsAndroid.requestMultiple([
            PermissionsAndroid.PERMISSIONS.CAMERA,
            PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
          ]);
          const cameraGranted =
            permissions[PermissionsAndroid.PERMISSIONS.CAMERA] ===
            PermissionsAndroid.RESULTS.GRANTED;
          const microphoneGranted =
            permissions[PermissionsAndroid.PERMISSIONS.RECORD_AUDIO] ===
            PermissionsAndroid.RESULTS.GRANTED;
          if (!cameraGranted || !microphoneGranted)
            throw new Error(
              'Camera and microphone permissions are required to start the call.',
            );
        }
        if (active) await start();
      } catch (error) {
        if (active)
          Alert.alert(
            'Unable to start camera and microphone',
            error instanceof Error
              ? error.message
              : 'Please check Android permissions and try again.',
          );
      }
    })();
    return () => {
      active = false;
      stop();
      setSpeakerphone(false);
    };
  }, [start, stop]);
  React.useEffect(() => {
    localStream?.getAudioTracks().forEach((track: any) => {
      track.enabled = mic;
    });
  }, [localStream, mic]);
  React.useEffect(() => {
    localStream?.getVideoTracks().forEach((track: any) => {
      track.enabled = camera;
    });
  }, [localStream, camera]);
  React.useEffect(() => {
    setSpeakerphone(speaker);
  }, [speaker]);
  const switchCamera = React.useCallback(() => {
    const track = localStream?.getVideoTracks?.()[0] as
      | ({ _switchCamera?: () => void } & object)
      | undefined;
    if (track?._switchCamera) {
      track._switchCamera();
      setFrontCamera(current => !current);
    }
  }, [localStream]);
  return (
    <View style={s.callScreen}>
      <View style={s.callHeaderOverlay}>
        <View>
          <Text style={s.eyebrow}>
            {role === 'host' ? 'HOSTING ROOM' : 'CONNECTED TO HOST'}
          </Text>
          <Text style={s.pageTitle}>Private call</Text>
        </View>
        <View style={s.connected}>
          <View style={s.dot} />
          <Text style={s.connectedText}>{status.toUpperCase()}</Text>
        </View>
      </View>
      <View style={s.stage}>
        {error && <Text style={s.discoveryError}>{error}</Text>}
        <View style={s.tiles}>
          {remoteStream ? (
            <RTCView
              streamURL={remoteStream.toURL()}
              style={s.rtcTile}
              objectFit="cover"
            />
          ) : (
            <View style={[s.tile, s.remote]}>
              <Text style={s.remoteIcon}>◎</Text>
              <Text style={s.tileCaption}>WAITING FOR REMOTE VIDEO</Text>
            </View>
          )}
          {localStream ? (
            <RTCView
              streamURL={localStream.toURL()}
              style={s.localTile}
              objectFit="cover"
              mirror={frontCamera}
            />
          ) : (
            <View style={[s.tile, s.localTile]}>
              <Text style={s.avatar}>You</Text>
              <Text style={s.tileCaption}>YOU</Text>
            </View>
          )}
        </View>
        <Text style={s.encrypted}>⌁ DIRECT · ENCRYPTED · LOCAL NETWORK</Text>
      </View>
      <View style={s.floatingControls}>
        <CallControl
          icon={mic ? '⌕' : '×'}
          label="Microphone"
          onPress={() => setMic(!mic)}
        />
        <CallControl
          icon={camera ? '□' : '×'}
          label="Camera"
          onPress={() => setCamera(!camera)}
        />
        <CallControl
          icon="↔"
          label="Switch"
          onPress={switchCamera}
        />
        <CallControl
          icon={speaker ? '◖' : '×'}
          label="Speaker"
          onPress={() => setSpeaker(!speaker)}
        />
      </View>
      <Pressable
        style={s.floatingEnd}
        onPress={() => {
          stop();
          onEnd();
        }}
      >
        <Text style={s.endText}>END CALL</Text>
      </Pressable>
    </View>
  );
}
