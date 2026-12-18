import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useHealthChat } from '@/context/HealthChatContext';
import { Avatar } from '@/components/common/Avatar';
import { CheckIcon } from '@/components/common/SvgIcons';
import { Colors, Fonts, Radii, Shadows } from '@/constants/theme';
import { useToast } from '@/components/common/Toast';

export function PatientChips() {
  const { members, activePatientIndex, setActivePatientIndex } = useHealthChat();
  const { showToast } = useToast();
  const activeMember = members[activePatientIndex] || members[0];

  const handleSelectPatient = (index: number) => {
    setActivePatientIndex(index);
    const memberName = members[index]?.n || 'Patient';
    showToast(`Switched consultation patient to ${memberName}`);
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.labelPrefix}>Consulting for:</Text>
        <Text style={styles.activePatientName}>{activeMember?.n || 'Me'}</Text>
        <View style={styles.relationBadge}>
          <Text style={styles.relationBadgeText}>{activeMember?.r || 'You'}</Text>
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipsScrollContent}>
        {members.map((member, index) => {
          const isActive = index === activePatientIndex;
          return (
            <TouchableOpacity
              key={`${member.n}_${index}`}
              style={[styles.chip, isActive && styles.chipActive]}
              onPress={() => handleSelectPatient(index)}
              activeOpacity={0.75}>
              <Avatar relation={member.r} name={member.n} size={22} radius={11} />
              <Text style={[styles.chipText, isActive && styles.chipTextActive]}>
                {member.n}
              </Text>
              {isActive && (
                <View style={styles.checkIconWrap}>
                  <CheckIcon size={10} color={Colors.terracotta} strokeWidth={3} />
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingTop: 8,
    paddingBottom: 10,
    backgroundColor: Colors.sand50,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    marginBottom: 8,
    gap: 6,
  },
  labelPrefix: {
    fontFamily: Fonts.sans,
    fontSize: 12,
    color: Colors.ink500,
  },
  activePatientName: {
    fontFamily: Fonts.sansBold,
    fontSize: 12.5,
    color: Colors.terracotta,
  },
  relationBadge: {
    backgroundColor: Colors.terracottaSoft,
    paddingHorizontal: 7,
    paddingVertical: 1.5,
    borderRadius: Radii.full,
    borderWidth: 1,
    borderColor: '#fed7aa',
  },
  relationBadgeText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 10.5,
    color: Colors.terracotta,
  },
  chipsScrollContent: {
    paddingHorizontal: 14,
    gap: 8,
    alignItems: 'center',
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 5,
    paddingLeft: 5,
    paddingRight: 12,
    borderRadius: Radii.full,
    backgroundColor: Colors.paper,
    borderWidth: 1.5,
    borderColor: Colors.borderSubtle,
    ...Shadows.subtle,
  },
  chipActive: {
    backgroundColor: Colors.terracottaSoft,
    borderColor: Colors.terracotta,
  },
  chipText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 12.5,
    color: Colors.ink800,
  },
  chipTextActive: {
    color: Colors.terracotta,
    fontFamily: Fonts.sansBold,
  },
  checkIconWrap: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#ffedd5',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: -2,
  },
});
