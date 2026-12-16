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
          <View style={s.connectionDiagram}>
            <View style={s.deviceBadge}>
              <Text style={s.deviceSymbol}>A</Text>
              <Text style={s.deviceName}>HOST</Text>
            </View>
            <View style={s.connectionPath}>
              <View style={s.connectionLine} />
              <Text style={s.connectionArrow}>↔</Text>
              <Text style={s.connectionLabel}>LOCAL WI-FI</Text>
            </View>
            <View style={s.deviceBadge}>
              <Text style={s.deviceSymbol}>B</Text>
              <Text style={s.deviceName}>CLIENT</Text>
            </View>
          </View>
          <Text style={s.graphicText}>AUDIO + VIDEO STAY BETWEEN DEVICES</Text>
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
