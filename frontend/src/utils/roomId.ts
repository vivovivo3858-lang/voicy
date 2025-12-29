/**
 * Generate a random room ID (6 characters, URL-safe)
 */
export function generateRoomId(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

/**
 * Validate room ID format
 */
export function isValidRoomId(roomId: string): boolean {
  if (!roomId || roomId.length === 0) {
    return false;
  }
  const urlSafePattern = /^[A-Za-z0-9_-]+$/;
  return urlSafePattern.test(roomId);
}
