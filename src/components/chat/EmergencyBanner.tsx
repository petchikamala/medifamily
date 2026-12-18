import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Linking } from 'react-native';
import { EmergencyIcon } from '@/components/common/SvgIcons';
import { Colors, Fonts, Radii, Shadows } from '@/constants/theme';

export function EmergencyBanner() {
  const handleCallEmergency = () => {
    Linking.openURL('tel:108');
  };

  return (
    <View style={styles.container}>
      <View style={styles.iconWrap}>
        <EmergencyIcon size={18} color={Colors.alert} />
      </View>
      <View style={styles.textWrap}>
        <Text style={styles.title}>Emergency Triage Protocol</Text>
        <Text style={styles.subtitle}>
          Chest pain, severe dyspnea, acute trauma or heavy bleeding.
        </Text>
      </View>
      <TouchableOpacity
        style={styles.callButton}
        onPress={handleCallEmergency}
        activeOpacity={0.8}
        accessibilityRole="button"
        accessibilityLabel="Call emergency 108">
        <Text style={styles.callButtonText}>Call 108</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 14,
    marginVertical: 6,
    backgroundColor: '#fef2f2',
    borderWidth: 1.5,
    borderColor: Colors.alertBorder,
    borderRadius: Radii.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    ...Shadows.subtle,
  },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: Radii.sm,
    backgroundColor: '#fee2e2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  textWrap: {
    flex: 1,
  },
  title: {
    fontFamily: Fonts.sansBold,
    fontSize: 12.5,
    color: '#991b1b',
    marginBottom: 1,
  },
  subtitle: {
    fontFamily: Fonts.sans,
    fontSize: 11,
    color: '#b91c1c',
    lineHeight: 14,
  },
  callButton: {
    backgroundColor: Colors.alert,
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: Radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.subtle,
  },
  callButtonText: {
    color: '#ffffff',
    fontFamily: Fonts.sansBold,
    fontSize: 12.5,
  },
});
