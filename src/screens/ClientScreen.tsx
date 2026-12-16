import React from 'react';
import { Switch, Text, TextInput, View } from 'react-native';
import { ActionButton, BackButton } from '../components/Common';
import { colors as C } from '../theme/colors';
import { useNearbyHosts } from '../services/discovery';
import { styles as s } from '../theme/styles';

export function ClientScreen({
  ip,
  onIpChange,
  onBack,
  onJoin,
}: {
  ip: string;
  onIpChange: (value: string) => void;
  onBack: () => void;
  onJoin: (hostIp?: string) => void;
}) {
  const { hosts, error } = useNearbyHosts();
  return (
    <View>
      <BackButton onPress={onBack} />
      <Text style={s.eyebrow}>DEVICE B · CLIENT</Text>
      <Text style={s.pageTitle}>Join a local room</Text>
      <Text style={s.subtitle}>
        Enter the host address shown on the other device.
      </Text>
      <Text style={s.label}>HOST IP ADDRESS</Text>
      <TextInput
        value={ip}
        onChangeText={onIpChange}
        keyboardType="numbers-and-punctuation"
        style={s.input}
        placeholder="192.168.1.10"
        placeholderTextColor={C.muted}
      />
      <Text style={s.helper}>Example: 192.168.43.1</Text>
      <View style={s.discovery}>
        <View style={s.signal}>
          <Text>⌁</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.discoveryTitle}>Looking for nearby hosts</Text>
          <Text style={s.helper}>
            Local discovery is available when Wi-Fi permissions are enabled.
          </Text>
        </View>
        <Switch value={true} trackColor={{ true: C.blue }} />
      </View>
      {error && <Text style={s.discoveryError}>{error}</Text>}
      {hosts.length > 0 ? (
        <View style={s.hostList}>
          {hosts.map(host => (
            <View key={host.ip} style={s.hostItem}>
              <View style={{ flex: 1 }}>
                <Text style={s.hostName}>{host.name}</Text>
                <Text style={s.helper}>
                  {host.roomId} · {host.ip}
                </Text>
              </View>
              <ActionButton text="JOIN" compact onPress={() => onJoin(host.ip)} />
            </View>
          ))}
        </View>
      ) : (
        <Text style={s.emptyHosts}>
          No nearby rooms yet. Keep the host screen open and make sure both
          devices are on the same Wi-Fi or hotspot.
        </Text>
      )}
      <ActionButton text="CONNECT TO HOST  →" onPress={() => onJoin()} />
    </View>
  );
}
