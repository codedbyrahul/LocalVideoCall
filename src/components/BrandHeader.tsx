import React from 'react';
import { Text, View } from 'react-native';
import { styles as s } from '../theme/styles';

export function BrandHeader() {
  return (
    <View style={s.top}>
      <View style={s.logo}>
        <Text style={s.logoText}>↗</Text>
      </View>
      <Text style={s.brand}>LOCALINK</Text>
      <View style={s.pill}>
        <View style={s.dot} />
        <Text style={s.pillText}>LOCAL ONLY</Text>
      </View>
    </View>
  );
}
