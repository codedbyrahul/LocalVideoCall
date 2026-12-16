import React, { useMemo, useState } from 'react';
import { Alert, ScrollView, StatusBar } from 'react-native';
import {
  SafeAreaView,
  SafeAreaProvider,
} from 'react-native-safe-area-context';
import { BrandHeader } from './src/components/BrandHeader';
import { CallScreen } from './src/screens/CallScreen';
import { ClientScreen } from './src/screens/ClientScreen';
import { HostScreen } from './src/screens/HostScreen';
import { WelcomeScreen } from './src/screens/WelcomeScreen';
import { CallRole, CallScreen as Screen } from './src/types/call';
import { styles } from './src/theme/styles';
import { getLocalIpAddress } from './src/native';

export default function App() {
  const [screen, setScreen] = useState<Screen>('welcome');
  const [role, setRole] = useState<CallRole>('host');
  const [ip, setIp] = useState('192.168.43.1');
  const [connectionIp, setConnectionIp] = useState('192.168.43.1');
  const [room, setRoom] = useState('');
  const [localIp, setLocalIp] = useState<string | null>(null);
  const [mic, setMic] = useState(true);
  const [camera, setCamera] = useState(true);
  const [speaker, setSpeaker] = useState(true);
  const roomId = useMemo(
    () =>
      room || `ROOM-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
    [room],
  );
  const backToWelcome = () => setScreen('welcome');
  const joinRoom = (hostIp?: string) => {
    const rawAddress = hostIp ?? ip ?? '';
    const address = typeof rawAddress === 'string'
      ? rawAddress.replace(/^\s+|\s+$/g, '').replace(/:8989$/, '')
      : '';
    if (!address)
      return Alert.alert(
        'Host address required',
        'Enter the host IP shown on the other device.',
      );
    setIp(address);
    setConnectionIp(address);
    setSpeaker(true);
    setScreen('call');
  };

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="dark-content" />
        {screen === 'call' ? (
          <CallScreen
            role={role}
            hostIp={connectionIp}
            room={roomId}
            mic={mic}
            camera={camera}
            speaker={speaker}
            setMic={setMic}
            setCamera={setCamera}
            setSpeaker={setSpeaker}
            onEnd={backToWelcome}
          />
        ) : (
          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
          >
            <BrandHeader />
            {screen === 'welcome' && (
              <WelcomeScreen
                onHost={() => {
                  setRole('host');
                  setRoom(roomId);
                  void getLocalIpAddress().then(setLocalIp).catch(() => setLocalIp(null));
                  setScreen('host');
                }}
                onClient={() => {
                  setRole('client');
                  setScreen('client');
                }}
              />
            )}
            {screen === 'host' && (
              <HostScreen
                room={roomId}
                localIp={localIp}
                onBack={backToWelcome}
                onStart={() => {
                  setSpeaker(true);
                  setScreen('call');
                }}
              />
            )}
            {screen === 'client' && (
              <ClientScreen
                ip={ip}
                onIpChange={setIp}
                onBack={backToWelcome}
                onJoin={joinRoom}
              />
            )}
          </ScrollView>
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
