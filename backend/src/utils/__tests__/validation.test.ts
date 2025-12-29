import { describe, it, expect } from '@jest/globals';
import * as fc from 'fast-check';
import { validateNickname, isValidNickname, isOnlyWhitespace } from '../validation.js';

describe('Validation Utils', () => {
  describe('Property Tests', () => {
    /**
     * Feature: talky-voice-chat, Property 5: Nickname validation
     * For any string input, the validation function should accept it if and only if 
     * its trimmed length is between 1 and 20 characters.
     * Validates: Requirements 2.1
     */
    it('Property 5: Nickname validation', () => {
      fc.assert(
        fc.property(
          fc.string(), // Any string
          (nickname) => {
            const result = validateNickname(nickname);
            const trimmed = nickname.trim();
            
            // Should be valid if and only if trimmed length is 1-20
            if (trimmed.length >= 1 && trimmed.length <= 20) {
              expect(result.valid).toBe(true);
              expect(result.error).toBeUndefined();
              expect(isValidNickname(nickname)).toBe(true);
            } else {
              expect(result.valid).toBe(false);
              expect(result.error).toBeDefined();
              expect(isValidNickname(nickname)).toBe(false);
            }
          }
        ),
        { numRuns: 100 }
      );
    });

    /**
     * Feature: talky-voice-chat, Property 8: Whitespace nickname rejection
     * For any string composed entirely of whitespace characters (spaces, tabs, newlines), 
     * the nickname validation should reject it.
     * Validates: Requirements 2.5
     */
    it('Property 8: Whitespace nickname rejection', () => {
      fc.assert(
        fc.property(
          fc.stringOf(fc.constantFrom(' ', '\t', '\n', '\r')), // Only whitespace chars
          (whitespaceStr) => {
            // All whitespace strings should be rejected
            const result = validateNickname(whitespaceStr);
            expect(result.valid).toBe(false);
            expect(isValidNickname(whitespaceStr)).toBe(false);
            
            // Should be detected as only whitespace
            expect(isOnlyWhitespace(whitespaceStr)).toBe(true);
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('Unit Tests', () => {
    it('accepts valid nicknames', () => {
      expect(isValidNickname('John')).toBe(true);
      expect(isValidNickname('A')).toBe(true);
      expect(isValidNickname('User123')).toBe(true);
      expect(isValidNickname('Twenty Characters!!')).toBe(true); // exactly 20
      expect(isValidNickname('  John  ')).toBe(true); // trimmed to valid length
    });

    it('rejects invalid nicknames', () => {
      expect(isValidNickname('')).toBe(false);
      expect(isValidNickname('   ')).toBe(false);
      expect(isValidNickname('\t\n')).toBe(false);
      expect(isValidNickname('This is way too long nickname')).toBe(false); // > 20 chars
    });

    it('provides error messages', () => {
      expect(validateNickname('').error).toContain('required');
      expect(validateNickname('   ').error).toContain('whitespace');
      expect(validateNickname('This is way too long nickname').error).toContain('20 characters');
    });

    it('detects whitespace-only strings', () => {
      expect(isOnlyWhitespace('')).toBe(true);
      expect(isOnlyWhitespace('   ')).toBe(true);
      expect(isOnlyWhitespace('\t\n\r')).toBe(true);
      expect(isOnlyWhitespace('  \t  \n  ')).toBe(true);
      
      expect(isOnlyWhitespace('a')).toBe(false);
      expect(isOnlyWhitespace('  a  ')).toBe(false);
    });
  });
});
