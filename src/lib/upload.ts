import { storage, STORAGE_BUCKET_ID } from './appwrite';
import { ID } from 'appwrite';

export async function uploadImage(file: File): Promise<string> {
  try {
    const response = await storage.createFile(
      STORAGE_BUCKET_ID,
      ID.unique(),
      file
    );
    return response.$id;
  } catch (error) {
    console.error('Upload error:', error);
    throw error;
  }
}

export async function deleteImage(fileId: string): Promise<boolean> {
  try {
    await storage.deleteFile(STORAGE_BUCKET_ID, fileId);
    return true;
  } catch (error) {
    console.error('Delete error:', error);
    return false;
  }
}

export function getImagePreviewUrl(fileId: string): string {
  if (!fileId) return '';
  return storage.getFileView(STORAGE_BUCKET_ID, fileId).toString();
}
