import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useAuth } from '@/context/AuthContext';
import { useHealthChat } from '@/context/HealthChatContext';
import {
  SymptomsIcon,
  MedicinesIcon,
  ReportsIcon,
  DietIcon,
  FirstAidIcon,
  ChildCareIcon,
} from '@/components/common/SvgIcons';
import { Colors, Fonts, Radii, Shadows } from '@/constants/theme';

interface TopicItem {
  id: string;
  title: string;
  prompt: string;
  icon: React.ReactNode;
  bg: string;
}

const TOPICS: TopicItem[] = [
  {
    id: 'symptoms',
    title: 'Symptoms',
    prompt: 'What are the early clinical symptoms of the seasonal flu?',
    icon: <SymptomsIcon size={22} color="#c2410c" />,
    bg: '#ffedd5',
  },
  {
    id: 'medicines',
    title: 'Medicines',
    prompt: 'What is the correct weight-based dose of paracetamol for adults?',
    icon: <MedicinesIcon size={22} color="#b45309" />,
    bg: '#fef3c7',
  },
  {
    id: 'reports',
    title: 'Reports',
    prompt: 'How do I interpret high HbA1c and fasting blood sugar on a lab report?',
    icon: <ReportsIcon size={22} color="#0369a1" />,
    bg: '#e0f2fe',
  },
  {
    id: 'diet',
    title: 'Diet & Nutrition',
    prompt: 'What is an evidence-based cardiac-safe Mediterranean diet plan?',
    icon: <DietIcon size={22} color="#047857" />,
    bg: '#d1fae5',
  },
  {
    id: 'first_aid',
    title: 'First Aid',
    prompt: 'What immediate first aid steps should I follow for a second-degree burn?',
    icon: <FirstAidIcon size={22} color="#b91c1c" />,
    bg: '#fee2e2',
  },
  {
    id: 'child_care',
    title: 'Pediatric Care',
    prompt: 'What should I do if my infant child develops a sudden fever at night?',
    icon: <ChildCareIcon size={22} color="#6d28d9" />,
    bg: '#ede9fe',
  },
];

function getGreeting(): string {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

export function WelcomeHero() {
  const { user } = useAuth();
  const { sendMessage } = useHealthChat();

  const userGreetingName = (() => {
    if (user.name?.trim()) {
      return user.name.trim().split(' ')[0];
    }
    if (user.email?.trim()) {
      return user.email.includes('@') ? user.email.split('@')[0] : user.email;
    }
    return '';
  })();

  const greetingLine = userGreetingName
    ? `${getGreeting()}, ${userGreetingName}`
    : getGreeting();

  const handleSelectPrompt = (promptText: string) => {
    sendMessage(promptText);
  };

  return (
    <View style={styles.container}>
      {/* Clean Claude-Style Greeting - No Card, Just The Two Lines */}
      <View style={styles.greetingWrap}>
        <Text style={styles.greetingTitle}>{greetingLine}</Text>
        <Text style={styles.greetingSubtitle}>How can I help you?</Text>
      </View>

      {/* Quick Topic Tiles */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Browse Clinical Topics</Text>
      </View>

      <View style={styles.tilesGrid}>
        {TOPICS.map(topic => (
          <TouchableOpacity
            key={topic.id}
            style={styles.tile}
            onPress={() => handleSelectPrompt(topic.prompt)}
            activeOpacity={0.75}>
            <View style={[styles.tileIconCircle, { backgroundColor: topic.bg }]}>
              {topic.icon}
            </View>
            <Text style={styles.tileTitle}>{topic.title}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 24,
  },
  greetingWrap: {
    paddingTop: 24,
    paddingBottom: 20,
    paddingHorizontal: 4,
  },
  greetingTitle: {
    fontFamily: Fonts.serifBold,
    fontSize: 28,
    color: Colors.ink900,
    lineHeight: 35,
    letterSpacing: -0.3,
  },
  greetingSubtitle: {
    fontFamily: Fonts.serif,
    fontSize: 20,
    color: Colors.ink500,
    lineHeight: 28,
    marginTop: 4,
  },
  sectionHeader: {
    marginTop: 6,
    marginBottom: 12,
  },
  sectionTitle: {
    fontFamily: Fonts.sansBold,
    fontSize: 12,
    color: Colors.ink400,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  tilesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  tile: {
    width: '31.2%',
    backgroundColor: Colors.paper,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    borderRadius: Radii.lg,
    paddingVertical: 14,
    paddingHorizontal: 8,
    alignItems: 'center',
    gap: 8,
    ...Shadows.subtle,
  },
  tileIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileTitle: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 11.5,
    color: Colors.ink900,
    textAlign: 'center',
  },
});
