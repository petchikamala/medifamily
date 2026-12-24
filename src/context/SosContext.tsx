import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from 'react';
import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Linking from 'expo-linking';
import * as Notifications from 'expo-notifications';
import { FamilyMember, MemberRelation, SosAlertEvent } from '@/types';
import { useAuth } from '@/context/AuthContext';
import { useHealthChat } from '@/context/HealthChatContext';
import {
  buildEmergencyMessage,
  dispatchExpoPushAlerts,
  dispatchSosWebhook,
  openEmergencySms,
  placePhoneCall,
  registerForSosNotificationsAsync,
  sanitizePhoneNumber,
  sendSosLocalNotification,
} from '@/services/sosService';

const SOS_LOGS_KEY = '@medifamily_sos_logs';
const SOS_WEBHOOK_KEY = '@medifamily_sos_webhook';

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: true,
      shouldSetBadge: true,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

export interface TriggerOutgoingSosOptions {
  targets: FamilyMember[];
  callPrimaryTarget?: boolean;
  sendSmsFallback?: boolean;
  customNote?: string;
}

export interface SimulateIncomingSosOptions {
  note?: string;
  autoDialPrompt?: boolean;
}

interface SosContextType {
  expoPushToken: string | null;
  sosLogs: SosAlertEvent[];
  activeIncomingAlert: SosAlertEvent | null;
  activeOutgoingAlert: SosAlertEvent | null;
  sosSheetVisible: boolean;
  preselectedMemberIndex: number | null;
  sosWebhookUrl: string;
  openSosSheet: (memberIndex?: number) => void;
  closeSosSheet: () => void;
  updateSosWebhookUrl: (url: string) => Promise<void>;
  triggerOutgoingSos: (
    options: TriggerOutgoingSosOptions
  ) => Promise<SosAlertEvent>;
  simulateIncomingFamilySos: (
    member: FamilyMember,
    options?: SimulateIncomingSosOptions
  ) => Promise<SosAlertEvent>;
  dismissIncomingAlert: () => void;
  dismissOutgoingAlert: () => void;
  resolveSosEvent: (id: string) => Promise<void>;
  clearSosLogs: () => Promise<void>;
}

const SosContext = createContext<SosContextType>({
  expoPushToken: null,
  sosLogs: [],
  activeIncomingAlert: null,
  activeOutgoingAlert: null,
  sosSheetVisible: false,
  preselectedMemberIndex: null,
  sosWebhookUrl: '',
  openSosSheet: () => {},
  closeSosSheet: () => {},
  updateSosWebhookUrl: async () => {},
  triggerOutgoingSos: async () => ({
    id: '',
    direction: 'outgoing',
    memberName: 'Family',
    relation: 'Other',
    message: '',
    timestamp: Date.now(),
    callInitiated: false,
    pushDispatched: false,
    status: 'active',
  }),
  simulateIncomingFamilySos: async () => ({
    id: '',
    direction: 'incoming',
    memberName: 'Family',
    relation: 'Other',
    message: '',
    timestamp: Date.now(),
    callInitiated: false,
    pushDispatched: false,
    status: 'active',
  }),
  dismissIncomingAlert: () => {},
  dismissOutgoingAlert: () => {},
  resolveSosEvent: async () => {},
  clearSosLogs: async () => {},
});

export function SosProvider({ children }: { children: ReactNode }) {
  const { user, userId, isAuthenticated, isLoading } = useAuth();
  const { members } = useHealthChat();
  const [expoPushToken, setExpoPushToken] = useState<string | null>(null);
  const [sosLogs, setSosLogs] = useState<SosAlertEvent[]>([]);
  const [activeIncomingAlert, setActiveIncomingAlert] =
    useState<SosAlertEvent | null>(null);
  const [activeOutgoingAlert, setActiveOutgoingAlert] =
    useState<SosAlertEvent | null>(null);
  const [sosSheetVisible, setSosSheetVisible] = useState(false);
  const [preselectedMemberIndex, setPreselectedMemberIndex] = useState<
    number | null
  >(null);
  const [sosWebhookUrl, setSosWebhookUrl] = useState('');

  const logsKey = userId ? `${SOS_LOGS_KEY}_${userId}` : null;
  const webhookKey = userId ? `${SOS_WEBHOOK_KEY}_${userId}` : null;

  const persistLogs = useCallback(
    async (nextLogs: SosAlertEvent[]) => {
      setSosLogs(nextLogs);
      if (logsKey) {
        await AsyncStorage.setItem(logsKey, JSON.stringify(nextLogs));
      }
    },
    [logsKey]
  );

  const appendLog = useCallback(
    async (event: SosAlertEvent) => {
      setSosLogs(prev => {
        if (prev.some(item => item.id === event.id)) return prev;
        const next = [event, ...prev].slice(0, 30);
        if (logsKey) {
          AsyncStorage.setItem(logsKey, JSON.stringify(next));
        }
        return next;
      });
    },
    [logsKey]
  );

  useEffect(() => {
    let active = true;
    async function initSosState() {
      if (!logsKey || !webhookKey) {
        if (active) {
          setSosLogs([]);
          setSosWebhookUrl('');
          setActiveIncomingAlert(null);
          setActiveOutgoingAlert(null);
          setSosSheetVisible(false);
          setPreselectedMemberIndex(null);
        }
        return;
      }

      try {
        const [storedLogs, storedWebhook] = await Promise.all([
          AsyncStorage.getItem(logsKey),
          AsyncStorage.getItem(webhookKey),
        ]);
        if (!active) return;
        setSosLogs(storedLogs ? JSON.parse(storedLogs) : []);
        setSosWebhookUrl(storedWebhook || '');
      } catch (e) {
        console.error('Failed to load SOS state', e);
      }

      const token = await registerForSosNotificationsAsync();
      if (active && token) {
        setExpoPushToken(token);
      }
    }

    initSosState();
    return () => {
      active = false;
    };
  }, [logsKey, webhookKey]);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    if (!requireOptionalNativeModule('ExpoWidgets')) return;

    let active = true;
    const familyContacts = members.slice(1);
    import('@/widgets/SosWidget')
      .then(mod => {
        if (!active) return;
        mod.default?.updateSnapshot({
          familyCount: familyContacts.length,
          primaryContact: familyContacts[0]?.n || 'Family',
        });
      })
      .catch(() => {
        // Ignore widget updates in environments without the native widget target
      });

    return () => {
      active = false;
    };
  }, [members]);

  const handleIncomingNotificationPayload = useCallback(
    (data: Record<string, unknown> | undefined) => {
      if (!data || data.type !== 'medifamily_sos') return;
      if (data.direction !== 'incoming') return;

      const event: SosAlertEvent = {
        id:
          typeof data.eventId === 'string'
            ? data.eventId
            : `sos_in_${Date.now()}`,
        direction: 'incoming',
        memberName:
          typeof data.memberName === 'string'
            ? data.memberName
            : 'Family Member',
        relation:
          typeof data.relation === 'string'
            ? (data.relation as MemberRelation)
            : 'Other',
        phone: typeof data.phone === 'string' ? data.phone : undefined,
        bloodGroup:
          typeof data.bloodGroup === 'string' ? data.bloodGroup : undefined,
        existingDiseases:
          typeof data.existingDiseases === 'string'
            ? data.existingDiseases
            : undefined,
        message:
          typeof data.message === 'string'
            ? data.message
            : 'Emergency SOS triggered! Please call immediately.',
        timestamp:
          typeof data.timestamp === 'number' ? data.timestamp : Date.now(),
        callInitiated: false,
        pushDispatched: true,
        status: 'active',
      };

      setActiveIncomingAlert(event);
      appendLog(event);
    },
    [appendLog]
  );

  useEffect(() => {
    if (Platform.OS === 'web') return;

    const receiveSub = Notifications.addNotificationReceivedListener(
      notification => {
        const data = notification.request.content.data as
          | Record<string, unknown>
          | undefined;
        handleIncomingNotificationPayload(data);
      }
    );

    const responseSub = Notifications.addNotificationResponseReceivedListener(
      response => {
        const data = response.notification.request.content.data as
          | Record<string, unknown>
          | undefined;
        handleIncomingNotificationPayload(data);
      }
    );

    return () => {
      receiveSub.remove();
      responseSub.remove();
    };
  }, [handleIncomingNotificationPayload]);

  const openSosSheet = useCallback((memberIndex?: number) => {
    setPreselectedMemberIndex(
      typeof memberIndex === 'number' ? memberIndex : null
    );
    setSosSheetVisible(true);
  }, []);

  useEffect(() => {
    if (Platform.OS === 'web' || isLoading || !isAuthenticated) return;

    const handleDeepLink = (url: string | null) => {
      if (!url) return;
      if (url.includes('medifamily://sos') || /\/sos(?:[?#]|$)/i.test(url)) {
        openSosSheet();
      }
    };

    Linking.getInitialURL()
      .then(handleDeepLink)
      .catch(() => {});

    const sub = Linking.addEventListener('url', event => {
      handleDeepLink(event.url);
    });

    return () => {
      sub.remove();
    };
  }, [isAuthenticated, isLoading, openSosSheet]);

  const closeSosSheet = useCallback(() => {
    setSosSheetVisible(false);
    setPreselectedMemberIndex(null);
  }, []);

  const updateSosWebhookUrl = useCallback(
    async (url: string) => {
      const clean = url.trim();
      setSosWebhookUrl(clean);
      if (webhookKey) {
        await AsyncStorage.setItem(webhookKey, clean);
      }
    },
    [webhookKey]
  );

  const triggerOutgoingSos = useCallback(
    async (options: TriggerOutgoingSosOptions): Promise<SosAlertEvent> => {
      const {
        targets,
        callPrimaryTarget = true,
        sendSmsFallback = false,
        customNote,
      } = options;

      const senderName = user.name?.trim() ? user.name.trim() : 'Primary User';
      const emergencyMessage = buildEmergencyMessage({
        senderName,
        note: customNote,
        bloodGroup: user.bloodGroup,
        existingDiseases: user.existingDiseases,
      });

      const targetNames =
        targets.length > 0 ? targets.map(t => t.n).join(', ') : 'Emergency 108';
      const phones = targets
        .map(t => sanitizePhoneNumber(t.phone))
        .filter(Boolean);
      const pushTokens = targets
        .map(t => t.expoPushToken || '')
        .filter(Boolean);

      const remoteCount = await dispatchExpoPushAlerts(pushTokens, {
        title: `🚨 SOS Alert from ${senderName}`,
        body: emergencyMessage,
        data: {
          type: 'medifamily_sos',
          direction: 'incoming',
          eventId: `sos_${Date.now()}`,
          memberName: senderName,
          relation: 'You',
          phone: user.phone || '',
          bloodGroup: user.bloodGroup || '',
          existingDiseases: user.existingDiseases || '',
          message: emergencyMessage,
          timestamp: Date.now(),
        },
      });

      const webhookOk = await dispatchSosWebhook(sosWebhookUrl, {
        type: 'medifamily_sos',
        direction: 'outgoing',
        sender: {
          name: senderName,
          phone: user.phone,
          bloodGroup: user.bloodGroup,
          existingDiseases: user.existingDiseases,
        },
        recipients: targets.map(t => ({
          name: t.n,
          relation: t.r,
          phone: t.phone,
          expoPushToken: t.expoPushToken,
        })),
        message: emergencyMessage,
        timestamp: Date.now(),
      });

      const localNotifOk = await sendSosLocalNotification({
        title: `🚨 SOS Dispatched to ${targetNames}`,
        body: emergencyMessage,
        data: {
          type: 'medifamily_sos',
          direction: 'outgoing',
        },
      });

      let callInitiated = false;
      if (callPrimaryTarget) {
        const primaryPhone = phones[0] || (targets.length === 0 ? '108' : '');
        if (primaryPhone) {
          callInitiated = await placePhoneCall(primaryPhone);
        }
      }

      if (sendSmsFallback && phones.length > 0) {
        await openEmergencySms(phones, emergencyMessage);
      }

      const event: SosAlertEvent = {
        id: `sos_out_${Date.now()}`,
        direction: 'outgoing',
        memberName: targetNames,
        relation: targets.length === 1 ? targets[0].r : 'Other',
        phone: phones[0],
        bloodGroup: user.bloodGroup,
        existingDiseases: user.existingDiseases,
        message: emergencyMessage,
        timestamp: Date.now(),
        callInitiated,
        pushDispatched: remoteCount > 0 || webhookOk || localNotifOk,
        status: 'active',
      };

      setActiveOutgoingAlert(event);
      await appendLog(event);
      return event;
    },
    [appendLog, sosWebhookUrl, user]
  );

  const simulateIncomingFamilySos = useCallback(
    async (
      member: FamilyMember,
      options?: SimulateIncomingSosOptions
    ): Promise<SosAlertEvent> => {
      const eventId = `sos_in_${Date.now()}`;
      const message = buildEmergencyMessage({
        senderName: `${member.n} (${member.r})`,
        note:
          options?.note ||
          'Triggered an emergency SOS and needs your immediate call back.',
        bloodGroup: member.bloodGroup,
        existingDiseases: member.existingDiseases,
      });

      const localNotifOk = await sendSosLocalNotification({
        title: `🚨 EMERGENCY SOS: ${member.n}`,
        body: message,
        data: {
          type: 'medifamily_sos',
          direction: 'incoming',
          eventId,
          memberName: member.n,
          relation: member.r,
          phone: member.phone || '',
          bloodGroup: member.bloodGroup || '',
          existingDiseases: member.existingDiseases || '',
          message,
          timestamp: Date.now(),
        },
      });

      let callInitiated = false;
      if (options?.autoDialPrompt && member.phone) {
        callInitiated = await placePhoneCall(member.phone);
      }

      const event: SosAlertEvent = {
        id: eventId,
        direction: 'incoming',
        memberName: member.n,
        relation: member.r,
        phone: member.phone,
        bloodGroup: member.bloodGroup,
        existingDiseases: member.existingDiseases,
        message,
        timestamp: Date.now(),
        callInitiated,
        pushDispatched: localNotifOk,
        status: 'active',
      };

      setActiveIncomingAlert(event);
      setActiveOutgoingAlert(event);
      await appendLog(event);
      return event;
    },
    [appendLog]
  );

  const dismissIncomingAlert = useCallback(() => {
    setActiveIncomingAlert(null);
  }, []);

  const dismissOutgoingAlert = useCallback(() => {
    setActiveOutgoingAlert(null);
  }, []);

  const resolveSosEvent = useCallback(
    async (id: string) => {
      const next = sosLogs.map(item =>
        item.id === id ? { ...item, status: 'resolved' as const } : item
      );
      await persistLogs(next);
      if (activeIncomingAlert?.id === id) {
        setActiveIncomingAlert(null);
      }
    },
    [activeIncomingAlert?.id, persistLogs, sosLogs]
  );

  const clearSosLogs = useCallback(async () => {
    await persistLogs([]);
  }, [persistLogs]);

  return (
    <SosContext.Provider
      value={{
        expoPushToken,
        sosLogs,
        activeIncomingAlert: isAuthenticated ? activeIncomingAlert : null,
        activeOutgoingAlert: isAuthenticated ? activeOutgoingAlert : null,
        sosSheetVisible: isAuthenticated && sosSheetVisible,
        preselectedMemberIndex,
        sosWebhookUrl,
        openSosSheet,
        closeSosSheet,
        updateSosWebhookUrl,
        triggerOutgoingSos,
        simulateIncomingFamilySos,
        dismissIncomingAlert,
        dismissOutgoingAlert,
        resolveSosEvent,
        clearSosLogs,
      }}>
      {children}
    </SosContext.Provider>
  );
}

export function useSos() {
  return useContext(SosContext);
}
