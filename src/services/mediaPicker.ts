import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { Attachment } from '@/types';

export async function takePhoto(): Promise<Attachment | null> {
  const { status } = await ImagePicker.requestCameraPermissionsAsync();
  if (status !== 'granted') {
    return null;
  }

  const result = await ImagePicker.launchCameraAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    quality: 0.8,
  });

  if (result.canceled || !result.assets || result.assets.length === 0) {
    return null;
  }

  const asset = result.assets[0];
  const fileName = asset.fileName || `Photo_${Date.now()}.jpg`;
  const fileSize = asset.fileSize || 1024 * 250; // fallback ~250KB

  return {
    name: fileName,
    size: fileSize,
    uri: asset.uri,
    kind: 'Camera',
    mimeType: asset.mimeType || 'image/jpeg',
  };
}

export async function pickPhotoFromGallery(): Promise<Attachment | null> {
  const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (status !== 'granted') {
    return null;
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    quality: 0.8,
  });

  if (result.canceled || !result.assets || result.assets.length === 0) {
    return null;
  }

  const asset = result.assets[0];
  const fileName = asset.fileName || `Clinical_Image_${Date.now()}.jpg`;
  const fileSize = asset.fileSize || 1024 * 320;

  return {
    name: fileName,
    size: fileSize,
    uri: asset.uri,
    kind: 'Photo',
    mimeType: asset.mimeType || 'image/jpeg',
  };
}

export async function pickDocument(): Promise<Attachment | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: ['application/pdf', 'image/*', 'text/plain', 'application/msword'],
    copyToCacheDirectory: true,
  });

  if (result.canceled || !result.assets || result.assets.length === 0) {
    return null;
  }

  const asset = result.assets[0];
  return {
    name: asset.name || `Lab_Report_${Date.now()}.pdf`,
    size: asset.size || 1024 * 180,
    uri: asset.uri,
    kind: 'Lab Document',
    mimeType: asset.mimeType || 'application/pdf',
  };
}
