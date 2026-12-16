import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { styles as s } from '../theme/styles';

export function RoleCard({
  icon,
  title,
  detail,
  action,
  onPress,
}: {
  icon: string;
  title: string;
  detail: string;
  action: string;
  onPress: () => void;
}) {
  return (
    <View style={s.card}>
      <View style={s.cardIcon}>
        <Text style={s.cardIconText}>{icon}</Text>
      </View>
      <Text style={s.cardTitle}>{title}</Text>
      <Text style={s.cardDetail}>{detail}</Text>
      <Pressable onPress={onPress} style={s.outline}>
        <Text style={s.outlineText}>{action} →</Text>
      </Pressable>
    </View>
  );
}
export function BackButton({ onPress }: { onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={s.back}>
      <Text style={s.backText}>← BACK</Text>
    </Pressable>
  );
}
export function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={s.row}>
      <Text style={s.rowLabel}>{label}</Text>
      <Text style={s.rowValue}>{value}</Text>
    </View>
  );
}
export function ActionButton({
  text,
  onPress,
  compact = false,
}: {
  text: string;
  onPress: () => void;
  compact?: boolean;
}) {
  return (
    <Pressable style={compact ? s.buttonCompact : s.button} onPress={onPress}>
      <Text style={compact ? s.buttonCompactText : s.buttonText}>{text}</Text>
    </Pressable>
  );
}
export function CallControl({
  icon,
  label,
  onPress,
}: {
  icon: string;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={s.control}>
      <Text style={s.controlIcon}>{icon}</Text>
      <Text style={s.controlLabel}>{label}</Text>
    </Pressable>
  );
}
