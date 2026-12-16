import React from 'react';
import {
  ActivityIndicator,
  AppState,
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
import { nativeCallEvents, restoreAudioRoute, setSpeakerphone } from '../native';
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
  const [permissionError, setPermissionError] = React.useState<string | null>(null);
  const {
    localStream,
    remoteStream,
    status,
    error,
    signalingReady,
    incomingCall,
    callAccepted,
    remoteHangup,
    start,
    acceptCall,
    rejectCall,
    requestCall,
    stop,
  } = usePeerCall(role, hostIp);
  useHostBeacon(role === 'host' && signalingReady, room, SIGNALING_PORT);
  React.useEffect(() => {
    if (!remoteHangup) return;
    stop();
    restoreAudioRoute();
    Alert.alert(
      'Call ended',
      role === 'client' ? 'The host ended the call.' : 'The client ended the call.',
      [{ text: 'OK', onPress: onEnd }],
      { cancelable: false },
    );
  }, [onEnd, remoteHangup, role, stop]);
  const ensureMediaPermissions = React.useCallback(async () => {
    if (Platform.OS !== 'android') return true;
    const permissions = await PermissionsAndroid.requestMultiple([
      PermissionsAndroid.PERMISSIONS.CAMERA,
      PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
    ]);
    return permissions[PermissionsAndroid.PERMISSIONS.CAMERA] === PermissionsAndroid.RESULTS.GRANTED &&
      permissions[PermissionsAndroid.PERMISSIONS.RECORD_AUDIO] === PermissionsAndroid.RESULTS.GRANTED;
  }, []);
  const retryAfterPermission = React.useCallback(async () => {
    setPermissionError(null);
    if (role === 'client' && !(await ensureMediaPermissions())) {
      setPermissionError('Camera and microphone permissions are required. Grant them in Settings, then retry.');
      return;
    }
    try { await start(); } catch (retryError) {
      setPermissionError(retryError instanceof Error ? retryError.message : 'Unable to connect.');
    }
  }, [ensureMediaPermissions, role, start]);
  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        if (role === 'client' && !(await ensureMediaPermissions())) {
          throw new Error('Camera and microphone permissions are required. Grant them, then tap Retry.');
        }
        if (active) await start();
      } catch (error) {
        if (active)
          setPermissionError(error instanceof Error ? error.message : 'Please check Android permissions and retry.');
      }
    })();
    return () => {
      active = false;
      stop();
      restoreAudioRoute();
    };
  }, [ensureMediaPermissions, role, start, stop]);
  React.useEffect(() => {
    const wasBackgrounded = { current: false };
    const subscription = AppState.addEventListener('change', nextState => {
      if (nextState === 'background' || nextState === 'inactive') {
        wasBackgrounded.current = true;
      } else if (nextState === 'active' && wasBackgrounded.current) {
        wasBackgrounded.current = false;
        localStream?.getAudioTracks().forEach((track: any) => { track.enabled = mic; });
        localStream?.getVideoTracks().forEach((track: any) => { track.enabled = camera; });
        setSpeakerphone(speaker);
      }
    });
    return () => subscription.remove();
  }, [camera, localStream, mic, speaker]);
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
    const subscription = nativeCallEvents.addListener('audioFocusChanged', (event: any) => {
      localStream?.getAudioTracks().forEach((track: any) => {
        track.enabled = event.hasFocus && mic;
      });
    });
    return () => subscription.remove();
  }, [localStream, mic]);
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
        {permissionError && <View style={s.incomingCall}><Text style={s.subtitle}>{permissionError}</Text><Pressable style={s.button} onPress={() => void retryAfterPermission()}><Text style={s.buttonText}>RETRY</Text></Pressable></View>}
        {role === 'host' && incomingCall && !callAccepted ? (
          <View style={s.incomingCall}>
            <Text style={s.pageTitle}>Incoming call</Text>
            <Text style={s.subtitle}>A nearby client wants to join this room.</Text>
            <View style={s.decisionButtons}>
            <Pressable style={s.acceptButton} onPress={async () => {
              if (Platform.OS === 'android') {
                const p = await PermissionsAndroid.requestMultiple([
                  PermissionsAndroid.PERMISSIONS.CAMERA,
                  PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
                ]);
                if (p[PermissionsAndroid.PERMISSIONS.CAMERA] !== PermissionsAndroid.RESULTS.GRANTED || p[PermissionsAndroid.PERMISSIONS.RECORD_AUDIO] !== PermissionsAndroid.RESULTS.GRANTED) {
                  Alert.alert('Permissions required', 'Allow camera and microphone access to accept this call.');
                  rejectCall();
                  return;
                }
              }
              try { await acceptCall(); } catch (e) { Alert.alert('Unable to accept call', e instanceof Error ? e.message : 'Please try again.'); rejectCall(); }
            }}><Text style={s.decisionButtonText}>ACCEPT</Text></Pressable>
            <Pressable style={s.rejectButton} onPress={rejectCall}><Text style={s.decisionButtonText}>REJECT</Text></Pressable>
            </View>
          </View>
        ) : null}
        {role === 'client' && !callAccepted && !error && status === 'connected' && (
          <View style={s.incomingCall}>
            <Text style={s.pageTitle}>Ready to call</Text>
            <Text style={s.subtitle}>Ask the host to accept your video call.</Text>
            <Pressable style={s.button} onPress={requestCall}>
              <Text style={s.buttonText}>CALL HOST</Text>
            </Pressable>
          </View>
        )}
        {role === 'client' && !callAccepted && !error && status === 'waiting for host' && <View style={s.waiting}><ActivityIndicator color="#FFFFFF" /><Text style={s.tileCaption}>WAITING FOR HOST RESPONSE</Text></View>}
        <View style={s.tiles}>
          {remoteStream ? (
            <RTCView
              streamURL={remoteStream.toURL()}
              style={s.rtcTile}
              objectFit="cover"
              zOrder={0}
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
              zOrder={1}
            />
          ) : (
            <View style={[s.tile, s.localTile]}>
              <Text style={s.avatar}>You</Text>
              <Text style={s.tileCaption}>YOU</Text>
            </View>
          )}
        </View>
        {/* <Text style={s.encrypted}>⌁ DIRECT · WEBRTC ENCRYPTION · LOCAL NETWORK</Text> */}
      </View>
      <View style={s.floatingControls}>
        <CallControl
          icon={mic ? '🎙️' : '🔇'}
          label="Microphone"
          onPress={() => setMic(!mic)}
        />
        <CallControl
          icon={camera ? '📹' : '🚫'}
          label="Camera"
          onPress={() => setCamera(!camera)}
        />
        <CallControl
          icon="🔄"
          label="Switch"
          onPress={switchCamera}
        />
        <CallControl
          icon={speaker ? '🔊' : '🔈'}
          label="Speaker"
          onPress={() => setSpeaker(!speaker)}
        />
      </View>
      {role === 'client' && (error || status === 'disconnected' || status === 'signaling error' || status === 'call rejected' || status === 'failed') && (
        <Pressable style={[s.floatingEnd, { bottom: 92, backgroundColor: '#2867D7', justifyContent: 'flex-start' }]} onPress={() => { void retryAfterPermission(); }}>
          <Text style={s.endText}>RECONNECT</Text>
        </Pressable>
      )}
      <Pressable
        style={s.floatingEnd}
        onPress={() => {
          stop();
          restoreAudioRoute();
          onEnd();
        }}
      >
        <Text style={s.endText}>END CALL</Text>
      </Pressable>
    </View>
  );
}
