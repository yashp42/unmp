import { describe, it, expect } from 'vitest';
import { registerSchema, loginSchema, loreEntrySchema } from '../server/schemas/index.js';

describe('Zod Validation Schemas', () => {
  it('should validate valid user registration payload', () => {
    const valid = {
      email: 'test@unmapped.music',
      username: 'ArchivistTest',
      handle: '@test',
      password: 'password123'
    };
    const result = registerSchema.safeParse(valid);
    expect(result.success).toBe(true);
  });

  it('should fail on invalid email in registration payload', () => {
    const invalid = {
      email: 'invalid-email',
      username: 'Test',
      handle: '@test',
      password: '123'
    };
    const result = registerSchema.safeParse(invalid);
    expect(result.success).toBe(false);
  });

  it('should validate valid lore entry payload', () => {
    const validLore = {
      title: 'Secret Session Tapes',
      category: 'Studio Tape',
      content: 'Lost 1994 reel recorded during late night sessions.',
      tags: ['Unreleased', 'Tape']
    };
    const result = loreEntrySchema.safeParse(validLore);
    expect(result.success).toBe(true);
  });
});
