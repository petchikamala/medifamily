import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useMemo,
  useRef,
  ReactNode,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Attachment, ChatSession, FamilyMember, MemberRelation, Message } from '@/types';
import { processClinicalTriage } from '@/services/clinicalTriageEngine';
import { useAuth } from '@/context/AuthContext';

const CHATS_STORAGE_KEY = '@medifamily_chats';
const MEMBERS_STORAGE_KEY = '@medifamily_members';
const DUMMY_PURGE_KEY = '@medifamily_purged_dummy_seed_v1';

const LEGACY_SEED_CHAT_TITLES = new Set([
  'Father’s fever for 2 days',
  'Child’s dry cough at night',
  'What does high blood sugar mean?',
  'Iron-rich foods for low iron',
  'Knee pain after walking',
  'Normal blood pressure range',
  'Seasonal allergy tips',
]);

const INITIAL_MEMBERS: FamilyMember[] = [
  {
    n: 'Me',
    r: 'You',
  },
];

const INITIAL_CHATS: ChatSession[] = [];

function isLegacySeedMember(m: FamilyMember): boolean {
  return (
    (m.n === 'Mother' && m.r === 'Mother' && m.age === '58' && m.height === '158 cm') ||
    (m.n === 'Father' && m.r === 'Father' && m.age === '63' && m.height === '168 cm') ||
    (m.n === 'Child' && m.r === 'Child' && m.age === '7' && m.height === '122 cm')
  );
}

interface HealthChatContextType {
  members: FamilyMember[];
  activePatientIndex: number;
  chats: ChatSession[];
  currentChatId: number | null;
  currentChat: ChatSession | null;
  isAiTyping: boolean;
  setActivePatientIndex: (index: number) => void;
  startNewChat: () => void;
  openChat: (id: number) => void;
  sendMessage: (text: string, attachment?: Attachment | null) => Promise<void>;
  renameChat: (id: number, title: string) => Promise<void>;
  deleteChat: (id: number) => Promise<void>;
  addFamilyMember: (
    name: string,
    relation: MemberRelation,
    vitals?: {
      phone?: string;
      expoPushToken?: string;
      age?: string;
      height?: string;
      weight?: string;
      bloodGroup?: string;
      existingDiseases?: string;
      photo?: string;
    }
  ) => Promise<void>;
  updatePrimaryMemberVitals: (vitals: {
    n?: string;
    phone?: string;
    expoPushToken?: string;
    photo?: string;
    age?: string;
    height?: string;
    weight?: string;
    bloodGroup?: string;
    existingDiseases?: string;
  }) => Promise<void>;
  updateFamilyMember: (
    index: number,
    updates: Partial<FamilyMember>
  ) => Promise<void>;
  updateFamilyMemberPhoto: (index: number, photoUri?: string) => Promise<void>;
  removeFamilyMember: (index: number) => Promise<void>;
}

const HealthChatContext = createContext<HealthChatContextType>({
  members: INITIAL_MEMBERS,
  activePatientIndex: 0,
  chats: INITIAL_CHATS,
  currentChatId: null,
  currentChat: null,
  isAiTyping: false,
  setActivePatientIndex: () => {},
  startNewChat: () => {},
  openChat: () => {},
  sendMessage: async () => {},
  renameChat: async () => {},
  deleteChat: async () => {},
  addFamilyMember: async () => {},
  updatePrimaryMemberVitals: async () => {},
  updateFamilyMember: async () => {},
  updateFamilyMemberPhoto: async () => {},
  removeFamilyMember: async () => {},
});

export function HealthChatProvider({ children }: { children: ReactNode }) {
  const { user, userId } = useAuth();
  const [rawMembers, setRawMembers] = useState<FamilyMember[]>(INITIAL_MEMBERS);
  const [activePatientIndex, setActivePatientIndex] = useState<number>(0);
  const [chats, setChats] = useState<ChatSession[]>(INITIAL_CHATS);
  const [currentChatId, setCurrentChatId] = useState<number | null>(null);
  const [isAiTyping, setIsAiTyping] = useState<boolean>(false);
  const activeUserIdRef = useRef<string | null>(userId);

  const chatsKey = userId ? `${CHATS_STORAGE_KEY}_${userId}` : null;
  const membersKey = userId ? `${MEMBERS_STORAGE_KEY}_${userId}` : null;

  useEffect(() => {
    activeUserIdRef.current = userId;
    let active = true;
    async function loadData() {
      if (!chatsKey || !membersKey) {
        if (active) {
          setChats(INITIAL_CHATS);
          setRawMembers(INITIAL_MEMBERS);
          setCurrentChatId(null);
          setActivePatientIndex(0);
          setIsAiTyping(false);
        }
        return;
      }

      try {
        const [storedChats, storedMembers, alreadyPurged] = await Promise.all([
          AsyncStorage.getItem(chatsKey),
          AsyncStorage.getItem(membersKey),
          AsyncStorage.getItem(DUMMY_PURGE_KEY),
        ]);

        let parsedChats: ChatSession[] = storedChats ? JSON.parse(storedChats) : [];
        let parsedMembers: FamilyMember[] = storedMembers
          ? JSON.parse(storedMembers)
          : INITIAL_MEMBERS;

        if (!alreadyPurged) {
          parsedChats = parsedChats.filter(
            c => !(c.id >= 1 && c.id <= 7 && LEGACY_SEED_CHAT_TITLES.has(c.title))
          );
          parsedMembers = parsedMembers.filter(m => !isLegacySeedMember(m));
          if (parsedMembers.length === 0) {
            parsedMembers = INITIAL_MEMBERS;
          }
          await Promise.all([
            AsyncStorage.setItem(chatsKey, JSON.stringify(parsedChats)),
            AsyncStorage.setItem(membersKey, JSON.stringify(parsedMembers)),
            AsyncStorage.setItem(DUMMY_PURGE_KEY, 'true'),
          ]);
        }

        if (!active) return;
        setChats(parsedChats);
        setRawMembers(parsedMembers.length > 0 ? parsedMembers : INITIAL_MEMBERS);
        setCurrentChatId(null);
        setActivePatientIndex(0);
      } catch (e) {
        console.error('Failed to load chat/member state', e);
      }
    }
    loadData();
    return () => {
      active = false;
    };
  }, [chatsKey, membersKey, userId]);

  const members = useMemo<FamilyMember[]>(() => {
    const baseList = rawMembers.length > 0 ? rawMembers : INITIAL_MEMBERS;
    const primary = baseList[0] || { n: 'Me', r: 'You' as const };
    const firstName = user.name?.trim() ? user.name.trim().split(' ')[0] : '';
    const syncedPrimary: FamilyMember = {
      ...primary,
      r: 'You',
      n: firstName || primary.n || 'Me',
      phone: user.phone || primary.phone,
      photo: user.photo ?? primary.photo,
      age: user.age || primary.age,
      height: user.height || primary.height,
      weight: user.weight || primary.weight,
      bloodGroup: user.bloodGroup || primary.bloodGroup,
      existingDiseases: user.existingDiseases || primary.existingDiseases,
    };
    return [syncedPrimary, ...baseList.slice(1)];
  }, [rawMembers, user]);

  const saveChats = async (newChats: ChatSession[]) => {
    setChats(newChats);
    if (chatsKey) {
      await AsyncStorage.setItem(chatsKey, JSON.stringify(newChats));
    }
  };

  const saveMembers = async (newMembers: FamilyMember[]) => {
    setRawMembers(newMembers);
    if (membersKey) {
      await AsyncStorage.setItem(membersKey, JSON.stringify(newMembers));
    }
  };

  const currentChat = chats.find(c => c.id === currentChatId) || null;

  const startNewChat = () => {
    setCurrentChatId(null);
  };

  const openChat = (id: number) => {
    const target = chats.find(c => c.id === id);
    if (!target) return;
    setCurrentChatId(id);
    const memberIndex = members.findIndex(m => m.n === target.who);
    if (memberIndex >= 0) {
      setActivePatientIndex(memberIndex);
    }
  };

  const sendMessage = async (text: string, attachment?: Attachment | null) => {
    const cleanText = (text || '').trim();
    if (!cleanText && !attachment) return;
    if (isAiTyping) return;

    let targetChatId = currentChatId;
    let updatedChats = [...chats];
    const activeMember = members[activePatientIndex] || members[0];

    if (targetChatId === null) {
      const derivedTitle = cleanText
        ? cleanText.length > 36
          ? cleanText.slice(0, 36) + '…'
          : cleanText
        : attachment?.name || 'Health Chat';

      const h = new Date().getHours();
      const greeting = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
      const initialWelcomeMessage: Message = {
        id: `ai_welcome_${Date.now()}`,
        r: 'ai',
        h: `${greeting}!\nHow can I help you?`,
        timestamp: Date.now() - 1000,
      };

      const newSession: ChatSession = {
        id: Date.now(),
        title: derivedTitle,
        who: activeMember.n,
        ts: Date.now(),
        msgs: [initialWelcomeMessage],
      };

      updatedChats.unshift(newSession);
      targetChatId = newSession.id;
      setCurrentChatId(newSession.id);
    }

    const userMessage: Message = {
      id: `usr_${Date.now()}`,
      r: 'me',
      t: cleanText,
      a: attachment || undefined,
      timestamp: Date.now(),
    };

    updatedChats = updatedChats.map(c => {
      if (c.id === targetChatId) {
        return {
          ...c,
          ts: Date.now(),
          msgs: [...c.msgs, userMessage],
        };
      }
      return c;
    });

    await saveChats(updatedChats);
    setIsAiTyping(true);
    const replyUserId = userId;
    const replyChatsKey = chatsKey;

    // Simulate AI clinical reasoning latency (~850ms)
    setTimeout(async () => {
      if (activeUserIdRef.current !== replyUserId) {
        setIsAiTyping(false);
        return;
      }
      const triage = processClinicalTriage(cleanText, attachment);

      const aiMessage: Message = {
        id: `ai_${Date.now()}`,
        r: triage.role,
        clinicalData: triage.clinicalData,
        h: triage.refusalText,
        timestamp: Date.now(),
      };

      setChats(prev => {
        const next = prev.map(c => {
          if (c.id === targetChatId) {
            return {
              ...c,
              ts: Date.now(),
              msgs: [...c.msgs, aiMessage],
            };
          }
          return c;
        });
        if (replyChatsKey) {
          AsyncStorage.setItem(replyChatsKey, JSON.stringify(next));
        }
        return next;
      });

      setIsAiTyping(false);
    }, 850);
  };

  const renameChat = async (id: number, newTitle: string) => {
    if (!newTitle.trim()) return;
    const next = chats.map(c => (c.id === id ? { ...c, title: newTitle.trim() } : c));
    await saveChats(next);
  };

  const deleteChat = async (id: number) => {
    const next = chats.filter(c => c.id !== id);
    if (currentChatId === id) {
      setCurrentChatId(null);
    }
    await saveChats(next);
  };

  const addFamilyMember = async (
    name: string,
    relation: MemberRelation,
    vitals?: {
      phone?: string;
      expoPushToken?: string;
      age?: string;
      height?: string;
      weight?: string;
      bloodGroup?: string;
      existingDiseases?: string;
      photo?: string;
    }
  ) => {
    if (!name.trim()) return;
    const newMember: FamilyMember = {
      n: name.trim(),
      r: relation,
      phone: vitals?.phone?.trim() || undefined,
      expoPushToken: vitals?.expoPushToken?.trim() || undefined,
      age: vitals?.age?.trim(),
      height: vitals?.height?.trim(),
      weight: vitals?.weight?.trim(),
      bloodGroup: vitals?.bloodGroup?.trim(),
      existingDiseases: vitals?.existingDiseases?.trim(),
      photo: vitals?.photo,
    };
    const next = [...members, newMember];
    await saveMembers(next);
  };

  const updatePrimaryMemberVitals = async (vitals: {
    n?: string;
    phone?: string;
    expoPushToken?: string;
    photo?: string;
    age?: string;
    height?: string;
    weight?: string;
    bloodGroup?: string;
    existingDiseases?: string;
  }) => {
    if (members.length === 0) return;
    const next = members.map((m, idx) =>
      idx === 0
        ? {
            ...m,
            ...vitals,
          }
        : m
    );
    await saveMembers(next);
  };

  const updateFamilyMember = async (
    index: number,
    updates: Partial<FamilyMember>
  ) => {
    if (index < 0 || index >= members.length) return;
    const next = members.map((m, idx) =>
      idx === index ? { ...m, ...updates } : m
    );
    await saveMembers(next);
  };

  const updateFamilyMemberPhoto = async (index: number, photoUri?: string) => {
    if (index < 0 || index >= members.length) return;
    const next = members.map((m, idx) =>
      idx === index ? { ...m, photo: photoUri } : m
    );
    await saveMembers(next);
  };

  const removeFamilyMember = async (index: number) => {
    if (index === 0) return; // Cannot remove Primary user
    const next = members.filter((_, i) => i !== index);
    if (activePatientIndex >= next.length || activePatientIndex === index) {
      setActivePatientIndex(0);
    }
    await saveMembers(next);
  };

  return (
    <HealthChatContext.Provider
      value={{
        members,
        activePatientIndex,
        chats,
        currentChatId,
        currentChat,
        isAiTyping,
        setActivePatientIndex,
        startNewChat,
        openChat,
        sendMessage,
        renameChat,
        deleteChat,
        addFamilyMember,
        updatePrimaryMemberVitals,
        updateFamilyMember,
        updateFamilyMemberPhoto,
        removeFamilyMember,
      }}>
      {children}
    </HealthChatContext.Provider>
  );
}

export function useHealthChat() {
  return useContext(HealthChatContext);
}
