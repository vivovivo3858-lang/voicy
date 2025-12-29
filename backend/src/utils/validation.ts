/**
 * Validate a nickname
 * Must be 1-20 characters after trimming
 * Must not be only whitespace
 */
export function validateNickname(nickname: string): { valid: boolean; error?: string } {
  if (!nickname) {
    return { valid: false, error: 'Nickname is required' };
  }

  const trimmed = nickname.trim();

  if (trimmed.length === 0) {
    return { valid: false, error: 'Nickname cannot be only whitespace' };
  }

  if (trimmed.length < 1) {
    return { valid: false, error: 'Nickname must be at least 1 character' };
  }

  if (trimmed.length > 20) {
    return { valid: false, error: 'Nickname must be at most 20 characters' };
  }

  return { valid: true };
}

/**
 * Check if a nickname is valid (boolean version)
 */
export function isValidNickname(nickname: string): boolean {
  return validateNickname(nickname).valid;
}

/**
 * Check if a string is only whitespace
 */
export function isOnlyWhitespace(str: string): boolean {
  return str.trim().length === 0;
}
