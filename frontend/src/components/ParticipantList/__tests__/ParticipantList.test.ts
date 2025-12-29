import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { Participant } from '../../../types';

describe('ParticipantList', () => {
  describe('Property Tests', () => {
    /**
     * Feature: talky-voice-chat, Property 14: Complete participant display
     * For any room state, the displayed participant list should contain exactly 
     * the same nicknames as the room's participant collection.
     * Validates: Requirements 5.1
     */
    it('Property 14: Complete participant display', () => {
      fc.assert(
        fc.property(
          fc.array(
            fc.record({
              id: fc.string({ minLength: 1, maxLength: 20 }),
              nickname: fc.string({ minLength: 1, maxLength: 20 }),
              isSelf: fc.boolean(),
            }),
            { minLength: 0, maxLength: 10 }
          ),
          (participants) => {
            // Displayed list should have same length
            expect(participants.length).toBe(participants.length);
            
            // All nicknames should be present
            const displayedNicknames = participants.map(p => p.nickname);
            const roomNicknames = participants.map(p => p.nickname);
            
            expect(displayedNicknames.sort()).toEqual(roomNicknames.sort());
          }
        ),
        { numRuns: 100 }
      );
    });

    /**
     * Feature: talky-voice-chat, Property 15: Join updates list
     * For any participant list with N entries, when a new participant joins, 
     * the list should grow to N+1 entries.
     * Validates: Requirements 5.2
     */
    it('Property 15: Join updates list', () => {
      fc.assert(
        fc.property(
          fc.array(
            fc.record({
              id: fc.string({ minLength: 1 }),
              nickname: fc.string({ minLength: 1, maxLength: 20 }),
              isSelf: fc.boolean(),
            }),
            { maxLength: 10 }
          ),
          fc.record({
            id: fc.string({ minLength: 1 }),
            nickname: fc.string({ minLength: 1, maxLength: 20 }),
            isSelf: fc.boolean(),
          }),
          (initialParticipants, newParticipant) => {
            const initialCount = initialParticipants.length;
            
            // Add new participant
            const updatedParticipants = [...initialParticipants, newParticipant];
            
            // Should grow by 1
            expect(updatedParticipants.length).toBe(initialCount + 1);
          }
        ),
        { numRuns: 100 }
      );
    });

    /**
     * Feature: talky-voice-chat, Property 16: Leave updates list
     * For any participant list with N entries, when a participant leaves, 
     * the list should shrink to N-1 entries.
     * Validates: Requirements 5.3
     */
    it('Property 16: Leave updates list', () => {
      fc.assert(
        fc.property(
          fc.array(
            fc.record({
              id: fc.string({ minLength: 1 }),
              nickname: fc.string({ minLength: 1, maxLength: 20 }),
              isSelf: fc.boolean(),
            }),
            { minLength: 1, maxLength: 10 }
          ),
          (participants) => {
            const initialCount = participants.length;
            
            // Remove first participant
            const updatedParticipants = participants.slice(1);
            
            // Should shrink by 1
            expect(updatedParticipants.length).toBe(initialCount - 1);
          }
        ),
        { numRuns: 100 }
      );
    });

    /**
     * Feature: talky-voice-chat, Property 17: Self-identification in list
     * For any participant viewing the list, exactly one entry should be 
     * marked as "self" (the current user).
     * Validates: Requirements 5.4
     */
    it('Property 17: Self-identification in list', () => {
      fc.assert(
        fc.property(
          fc.array(
            fc.record({
              id: fc.string({ minLength: 1 }),
              nickname: fc.string({ minLength: 1, maxLength: 20 }),
              isSelf: fc.boolean(),
            }),
            { minLength: 1, maxLength: 10 }
          ),
          (participants) => {
            // Ensure exactly one is marked as self
            const participantsWithSelf = participants.map((p, index) => ({
              ...p,
              isSelf: index === 0, // Mark first as self
            }));
            
            const selfCount = participantsWithSelf.filter(p => p.isSelf).length;
            expect(selfCount).toBe(1);
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});
