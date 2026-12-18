import { Linking, Platform } from 'react-native';
import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Attachment, SavedUpload } from '@/types';

const UPLOADS_FOLDER_NAME = 'medifamily_uploads';

function sanitizeFileName(rawName: string): string {
  const cleaned = rawName.trim().replace(/[^a-zA-Z0-9._-]/g, '_');
  return cleaned || `document_${Date.now()}`;
}

async function blobUriToDataUrl(uri: string): Promise<string> {
  if (typeof fetch !== 'function' || typeof FileReader === 'undefined') {
    return uri;
  }

  const response = await fetch(uri);
  const blob = await response.blob();
  // Avoid storing oversized blobs (>3.5 MB) inside Web localStorage
  if (blob.size > 3.5 * 1024 * 1024) {
    return uri;
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        resolve(uri);
      }
    };
    reader.onerror = () => reject(new Error('Failed to read blob URI'));
    reader.readAsDataURL(blob);
  });
}

function getUploadsDirectory(): Directory {
  const dir = new Directory(Paths.document, UPLOADS_FOLDER_NAME);
  if (!dir.exists) {
    dir.create({ idempotent: true, intermediates: true });
  }
  return dir;
}

export function isImageUpload(upload: Pick<Attachment, 'kind' | 'mimeType' | 'name'>): boolean {
  if (upload.mimeType?.startsWith('image/')) return true;
  if (upload.kind === 'Camera' || upload.kind === 'Photo') return true;
  return /\.(png|jpe?g|webp|gif|heic|bmp)$/i.test(upload.name);
}

export function formatUploadSize(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 KB';
  if (bytes >= 1048576) {
    return `${(bytes / 1048576).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export async function persistAttachmentFile(
  attachment: Attachment
): Promise<{ uri: string | undefined; isPermanent: boolean }> {
  const sourceUri = attachment.uri;
  if (!sourceUri) {
    return { uri: undefined, isPermanent: false };
  }

  if (Platform.OS === 'web') {
    try {
      if (sourceUri.startsWith('blob:')) {
        const dataUri = await blobUriToDataUrl(sourceUri);
        return {
          uri: dataUri,
          isPermanent: dataUri.startsWith('data:'),
        };
      }
      return {
        uri: sourceUri,
        isPermanent: sourceUri.startsWith('data:'),
      };
    } catch {
      return { uri: sourceUri, isPermanent: false };
    }
  }

  try {
    const uploadsDir = getUploadsDirectory();
    const safeName = `${Date.now()}_${sanitizeFileName(attachment.name)}`;
    const destFile = new File(uploadsDir, safeName);
    const srcFile = new File(sourceUri);

    await srcFile.copy(destFile);
    return {
      uri: destFile.uri,
      isPermanent: true,
    };
  } catch {
    return {
      uri: sourceUri,
      isPermanent: false,
    };
  }
}

export async function deletePersistedFile(uri?: string): Promise<void> {
  if (!uri || Platform.OS === 'web') return;
  if (!uri.includes(UPLOADS_FOLDER_NAME)) return;

  try {
    const file = new File(uri);
    if (file.exists) {
      file.delete();
    }
  } catch {
    // Ignore cleanup errors for missing or already-removed files
  }
}

export async function readTextUploadPreview(uri?: string): Promise<string | null> {
  if (!uri) return null;

  try {
    if (Platform.OS === 'web') {
      if (uri.startsWith('data:text/')) {
        const res = await fetch(uri);
        const text = await res.text();
        return text.slice(0, 4000);
      }
      return null;
    }

    const file = new File(uri);
    if (!file.exists) return null;
    const text = await file.text();
    return text.slice(0, 4000);
  } catch {
    return null;
  }
}

export async function openUploadFile(
  upload: SavedUpload
): Promise<'previewed' | 'shared' | 'opened' | 'unavailable'> {
  if (!upload.uri) return 'unavailable';

  if (Platform.OS === 'web') {
    try {
      await Linking.openURL(upload.uri);
      return 'opened';
    } catch {
      return 'unavailable';
    }
  }

  try {
    const file = new File(upload.uri);
    if (file.exists) {
      const canPreview = await file.canPreview({
        mimeType: upload.mimeType,
      });
      if (canPreview) {
        await file.preview({
          title: upload.name,
          mimeType: upload.mimeType,
        });
        return 'previewed';
      }
    }
  } catch {
    // Fall through to Sharing API
  }

  try {
    const sharingAvailable = await Sharing.isAvailableAsync();
    if (sharingAvailable) {
      await Sharing.shareAsync(upload.uri, {
        dialogTitle: upload.name,
        mimeType: upload.mimeType,
      });
      return 'shared';
    }
  } catch {
    return 'unavailable';
  }

  return 'unavailable';
}
