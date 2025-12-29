import { nanoid } from 'nanoid';

/**
 * Generate a URL-safe room ID
 * Uses nanoid which generates URL-safe IDs by default (A-Za-z0-9_-)
 */
export function generateRoomId(): string {
  return nanoid(10); // 10 characters, URL-safe
}

/**
 * Validate that a room ID is URL-safe
 * URL-safe characters: A-Z, a-z, 0-9, hyphen (-), underscore (_)
 */
export function isValidRoomId(roomId: string): boolean {
  if (!roomId || roomId.length === 0) {
    return false;
  }

  // Check if string contains only URL-safe characters
  const urlSafePattern = /^[A-Za-z0-9_-]+$/;
  return urlSafePattern.test(roomId);
}

/**
 * Sanitize a room ID to make it URL-safe
 * Removes any non-URL-safe characters
 */
export function sanitizeRoomId(roomId: string): string {
  return roomId.replace(/[^A-Za-z0-9_-]/g, '');
}
