import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Attachment, SavedUpload } from '@/types';
import { useAuth } from '@/context/AuthContext';
import {
  deletePersistedFile,
  persistAttachmentFile,
} from '@/services/uploadStorage';

const UPLOADS_STORAGE_KEY = '@medifamily_saved_uploads';

interface UploadsContextType {
  uploads: SavedUpload[];
  isLoadingUploads: boolean;
  queuedChatAttachment: Attachment | null;
  saveUpload: (
    attachment: Attachment,
    memberName?: string
  ) => Promise<SavedUpload>;
  deleteUpload: (id: string) => Promise<void>;
  queueUploadForChat: (upload: SavedUpload) => void;
  consumeQueuedChatAttachment: () => void;
}

const UploadsContext = createContext<UploadsContextType>({
  uploads: [],
  isLoadingUploads: true,
  queuedChatAttachment: null,
  saveUpload: async attachment => ({
    ...attachment,
    id: '',
    uploadedAt: Date.now(),
  }),
  deleteUpload: async () => {},
  queueUploadForChat: () => {},
  consumeQueuedChatAttachment: () => {},
});

export function UploadsProvider({ children }: { children: ReactNode }) {
  const { userId } = useAuth();
  const [uploads, setUploads] = useState<SavedUpload[]>([]);
  const [isLoadingUploads, setIsLoadingUploads] = useState(true);
  const [queuedChatAttachment, setQueuedChatAttachment] =
    useState<Attachment | null>(null);
  const storageKey = userId ? `${UPLOADS_STORAGE_KEY}_${userId}` : null;

  useEffect(() => {
    let active = true;
    async function loadSavedUploads() {
      if (!storageKey) {
        if (active) {
          setUploads([]);
          setQueuedChatAttachment(null);
          setIsLoadingUploads(false);
        }
        return;
      }

      setIsLoadingUploads(true);
      try {
        const stored = await AsyncStorage.getItem(storageKey);
        if (active) {
          setUploads(stored ? JSON.parse(stored) : []);
          setQueuedChatAttachment(null);
        }
      } catch (e) {
        console.error('Failed to load saved uploads', e);
      } finally {
        if (active) {
          setIsLoadingUploads(false);
        }
      }
    }
    loadSavedUploads();
    return () => {
      active = false;
    };
  }, [storageKey]);

  const saveUpload = useCallback(
    async (
      attachment: Attachment,
      memberName?: string
    ): Promise<SavedUpload> => {
      if (attachment.uri) {
        const existing = uploads.find(item => item.uri === attachment.uri);
        if (existing) {
          return existing;
        }
      }

      const persisted = await persistAttachmentFile(attachment);

      const newUpload: SavedUpload = {
        id: `upl_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        name: attachment.name,
        size: attachment.size,
        uri: persisted.uri,
        kind: attachment.kind,
        mimeType: attachment.mimeType,
        memberName: memberName || 'Family',
        uploadedAt: Date.now(),
        isPermanent: persisted.isPermanent,
      };

      setUploads(prev => {
        const next = [newUpload, ...prev];
        if (storageKey) {
          AsyncStorage.setItem(storageKey, JSON.stringify(next));
        }
        return next;
      });
      return newUpload;
    },
    [storageKey, uploads]
  );

  const deleteUpload = useCallback(
    async (id: string) => {
      const target = uploads.find(item => item.id === id);
      if (target?.uri) {
        await deletePersistedFile(target.uri);
      }
      setUploads(prev => {
        const next = prev.filter(item => item.id !== id);
        if (storageKey) {
          AsyncStorage.setItem(storageKey, JSON.stringify(next));
        }
        return next;
      });
    },
    [storageKey, uploads]
  );

  const queueUploadForChat = useCallback((upload: SavedUpload) => {
    setQueuedChatAttachment({
      name: upload.name,
      size: upload.size,
      uri: upload.uri,
      kind: upload.kind,
      mimeType: upload.mimeType,
    });
  }, []);

  const consumeQueuedChatAttachment = useCallback(() => {
    setQueuedChatAttachment(null);
  }, []);

  return (
    <UploadsContext.Provider
      value={{
        uploads,
        isLoadingUploads,
        queuedChatAttachment,
        saveUpload,
        deleteUpload,
        queueUploadForChat,
        consumeQueuedChatAttachment,
      }}>
      {children}
    </UploadsContext.Provider>
  );
}

export function useUploads() {
  return useContext(UploadsContext);
}
