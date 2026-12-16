import React from 'react';
import { Text, View } from 'react-native';
import { RoleCard } from '../components/Common';
import { styles as s } from '../theme/styles';

export function WelcomeScreen({
  onHost,
  onClient,
}: {
  onHost: () => void;
  onClient: () => void;
}) {
  return (
    <View>
      <View style={s.hero}>
        <Text style={s.eyebrow}>PEER-TO-PEER VIDEO</Text>
        <Text style={s.title}>Talk freely.{'\n'}Stay local.</Text>
        <Text style={s.subtitle}>
          A direct, private video call over the same Wi-Fi network. No accounts.
          No cloud. No compromise.
        </Text>
        <View style={s.graphic}>
          <Text style={s.arrow}>↗</Text>
          <Text style={s.graphicText}>DIRECT LINK</Text>
        </View>
      </View>
      <Text style={s.section}>Choose your role</Text>
      <View style={s.grid}>
        <RoleCard
          icon="⌂"
          title="Host a room"
          detail="Start a local server and share your room details."
          action="CREATE ROOM"
          onPress={onHost}
        />
        <RoleCard
          icon="→"
          title="Join a room"
          detail="Connect to a host on your local network."
          action="JOIN ROOM"
          onPress={onClient}
        />
      </View>
      <View style={s.info}>
        <Text style={s.infoIcon}>i</Text>
        <Text style={s.infoText}>
          Both devices must be connected to the same Wi-Fi network or mobile
          hotspot.
        </Text>
      </View>
    </View>
  );
}
