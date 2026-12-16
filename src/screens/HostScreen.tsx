import React from 'react';
import { Text, View } from 'react-native';
import { ActionButton, BackButton, DetailRow } from '../components/Common';
import { styles as s } from '../theme/styles';

export function HostScreen({
  room,
  onBack,
  onStart,
}: {
  room: string;
  onBack: () => void;
  onStart: () => void;
}) {
  return (
    <View>
      <BackButton onPress={onBack} />
      <Text style={s.eyebrow}>DEVICE A · HOST</Text>
      <Text style={s.pageTitle}>Create a local room</Text>
      <Text style={s.subtitle}>
        Start the server and wait for a nearby device to connect.
      </Text>
      <View style={s.room}>
        <Text style={s.label}>YOUR ROOM ID</Text>
        <Text style={s.roomId}>{room}</Text>
        <Text style={s.roomHint}>
          Share this ID with the person joining your call.
        </Text>
      </View>
      <DetailRow label="Network" value="Same Wi-Fi / hotspot" />
      <DetailRow label="Signaling" value="Local device only" />
      <DetailRow label="Encryption" value="Direct peer connection" />
      <ActionButton text="START LOCAL SERVER  →" onPress={onStart} />
      <Text style={s.center}>
        Your camera and microphone will be requested when the call starts.
      </Text>
    </View>
  );
}
