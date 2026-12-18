import { Linking, Platform } from 'react-native';
import * as Device from 'expo-device';
import {
  AndroidImportance,
  AndroidNotificationPriority,
  AndroidNotificationVisibility,
  getExpoPushTokenAsync,
  getPermissionsAsync,
  requestPermissionsAsync,
  scheduleNotificationAsync,
  setNotificationChannelAsync,
} from 'expo-notifications';
import Constants from 'expo-constants';

export const SOS_CHANNEL_ID = 'medifamily_sos_emergency';

export function sanitizePhoneNumber(phone?: string): string {
  if (!phone) return '';
  return phone.trim().replace(/[^\d+]/g, '');
}

export function buildEmergencyMessage(params: {
  senderName: string;
  note?: string;
  bloodGroup?: string;
  existingDiseases?: string;
}): string {
  const { senderName, note, bloodGroup, existingDiseases } = params;
  const parts = [
    `MEDIFAMILY SOS ALERT from ${senderName}:`,
    note?.trim() || 'Emergency medical assistance needed right away.',
  ];
  if (bloodGroup?.trim()) {
    parts.push(`Blood Group: ${bloodGroup.trim()}`);
  }
  if (existingDiseases?.trim() && existingDiseases.trim() !== 'None') {
    parts.push(`Conditions: ${existingDiseases.trim()}`);
  }
  parts.push('Please call back immediately.');
  return parts.join(' ');
}

export async function placePhoneCall(phone?: string): Promise<boolean> {
  const clean = sanitizePhoneNumber(phone);
  if (!clean) return false;
  try {
    const url = `tel:${clean}`;
    await Linking.openURL(url);
    return true;
  } catch {
    return false;
  }
}

export async function openEmergencySms(
  phones: string[],
  message: string
): Promise<boolean> {
  const validPhones = phones.map(sanitizePhoneNumber).filter(Boolean);
  if (validPhones.length === 0) return false;

  try {
    const recipients = validPhones.join(',');
    const separator = Platform.OS === 'ios' ? '&' : '?';
    const url = `sms:${recipients}${separator}body=${encodeURIComponent(message)}`;
    await Linking.openURL(url);
    return true;
  } catch {
    return false;
  }
}

export async function registerForSosNotificationsAsync(): Promise<string | null> {
  if (Platform.OS === 'web') {
    return null;
  }

  try {
    if (Platform.OS === 'android') {
      await setNotificationChannelAsync(SOS_CHANNEL_ID, {
        name: 'MediFamily Emergency SOS',
        importance: AndroidImportance.MAX,
        vibrationPattern: [0, 400, 200, 400, 200, 400],
        lightColor: '#dc2626',
        bypassDnd: true,
        lockscreenVisibility: AndroidNotificationVisibility.PUBLIC,
        sound: 'default',
      });
    }

    const { status: existingStatus } = await getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      return null;
    }

    if (!Device.isDevice) {
      return null;
    }

    const projectId =
      Constants?.expoConfig?.extra?.eas?.projectId ??
      Constants?.easConfig?.projectId;

    const tokenRes = await getExpoPushTokenAsync(
      projectId ? { projectId } : undefined
    );
    return tokenRes.data || null;
  } catch {
    return null;
  }
}

export async function sendSosLocalNotification(params: {
  title: string;
  body: string;
  data?: Record<string, unknown>;
}): Promise<boolean> {
  if (Platform.OS === 'web') {
    return false;
  }

  try {
    await scheduleNotificationAsync({
      content: {
        title: params.title,
        body: params.body,
        sound: true,
        priority: AndroidNotificationPriority.MAX,
        data: params.data || {},
        ...(Platform.OS === 'android' ? { channelId: SOS_CHANNEL_ID } : {}),
      },
      trigger: null,
    });
    return true;
  } catch {
    return false;
  }
}

export async function dispatchExpoPushAlerts(
  tokens: string[],
  params: {
    title: string;
    body: string;
    data: Record<string, unknown>;
  }
): Promise<number> {
  const validTokens = tokens
    .map(t => t.trim())
    .filter(t => t.startsWith('ExponentPushToken[') || t.startsWith('ExpoPushToken['));

  if (validTokens.length === 0) return 0;

  try {
    const messages = validTokens.map(to => ({
      to,
      sound: 'default',
      title: params.title,
      body: params.body,
      priority: 'high',
      channelId: SOS_CHANNEL_ID,
      data: params.data,
    }));

    const res = await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Accept-Encoding': 'gzip, deflate',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(messages),
    });

    if (!res.ok) return 0;
    return validTokens.length;
  } catch {
    return 0;
  }
}

export async function dispatchSosWebhook(
  webhookUrl: string,
  payload: Record<string, unknown>
): Promise<boolean> {
  const trimmed = webhookUrl.trim();
  if (!trimmed || !/^https?:\/\//i.test(trimmed)) return false;

  try {
    const res = await fetch(trimmed, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return res.ok;
  } catch {
    return false;
  }
}
