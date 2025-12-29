import { describe, it, expect } from '@jest/globals';
import * as fc from 'fast-check';
import { generateRoomId, isValidRoomId, sanitizeRoomId } from '../roomId.js';

describe('Room ID Utils', () => {
  describe('Property Tests', () => {
    /**
     * Feature: talky-voice-chat, Property 2: URL-safe room identifiers
     * For any generated room ID, it should contain only characters that are 
     * valid in URLs without encoding (alphanumeric, hyphens, underscores).
     * Validates: Requirements 1.2
     */
    it('Property 2: URL-safe room identifiers', () => {
      fc.assert(
        fc.property(
          fc.constant(null), // No input needed, we generate IDs
          () => {
            // Generate a room ID
            const roomId = generateRoomId();
            
            // Should not be empty
            expect(roomId.length).toBeGreaterThan(0);
            
            // Should only contain URL-safe characters (A-Z, a-z, 0-9, -, _)
            const urlSafePattern = /^[A-Za-z0-9_-]+$/;
            expect(urlSafePattern.test(roomId)).toBe(true);
            
            // Should be valid according to our validator
            expect(isValidRoomId(roomId)).toBe(true);
            
            // Should not need encoding in URL (no special chars)
            const encoded = encodeURIComponent(roomId);
            expect(encoded).toBe(roomId);
          }
        ),
        { numRuns: 100 }
      );
    });

    /**
     * Additional property: Validation consistency
     * For any string, if it passes validation, it should only contain URL-safe characters
     */
    it('validates only URL-safe strings', () => {
      fc.assert(
        fc.property(
          fc.string(), // Any string
          (str) => {
            const isValid = isValidRoomId(str);
            
            if (isValid) {
              // If valid, must match URL-safe pattern
              const urlSafePattern = /^[A-Za-z0-9_-]+$/;
              expect(urlSafePattern.test(str)).toBe(true);
              expect(str.length).toBeGreaterThan(0);
            }
          }
        ),
        { numRuns: 100 }
      );
    });

    /**
     * Additional property: Sanitization produces valid IDs
     * For any string, sanitizing it should produce a valid room ID (if non-empty)
     */
    it('sanitization produces valid IDs', () => {
      fc.assert(
        fc.property(
          fc.string({ minLength: 1 }), // Non-empty string
          (str) => {
            const sanitized = sanitizeRoomId(str);
            
            // Sanitized string should only contain URL-safe characters
            if (sanitized.length > 0) {
              expect(isValidRoomId(sanitized)).toBe(true);
            }
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('Unit Tests', () => {
    it('generates non-empty room IDs', () => {
      const roomId = generateRoomId();
      expect(roomId).toBeTruthy();
      expect(roomId.length).toBeGreaterThan(0);
    });

    it('generates unique room IDs', () => {
      const ids = new Set();
      for (let i = 0; i < 100; i++) {
        ids.add(generateRoomId());
      }
      expect(ids.size).toBe(100); // All should be unique
    });

    it('validates correct room IDs', () => {
      expect(isValidRoomId('abc123')).toBe(true);
      expect(isValidRoomId('room-123')).toBe(true);
      expect(isValidRoomId('room_123')).toBe(true);
      expect(isValidRoomId('ABC-xyz_123')).toBe(true);
    });

    it('rejects invalid room IDs', () => {
      expect(isValidRoomId('')).toBe(false);
      expect(isValidRoomId('room 123')).toBe(false); // space
      expect(isValidRoomId('room@123')).toBe(false); // @
      expect(isValidRoomId('room#123')).toBe(false); // #
      expect(isValidRoomId('room/123')).toBe(false); // /
    });

    it('sanitizes room IDs correctly', () => {
      expect(sanitizeRoomId('room 123')).toBe('room123');
      expect(sanitizeRoomId('room@123')).toBe('room123');
      expect(sanitizeRoomId('room#test!')).toBe('roomtest');
      expect(sanitizeRoomId('valid-room_123')).toBe('valid-room_123');
    });
  });
});
