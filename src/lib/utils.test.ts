import { describe, it, expect } from 'vitest';
import { cn } from '@/lib/utils';

describe('cn utility', () => {
  it('merges class names and resolves Tailwind conflicts (last wins)', () => {
    const result = cn('px-2 py-1', 'px-4');
    expect(result).toBe('py-1 px-4');
  });

  it('drops falsy values', () => {
    const result = cn('base', false && 'conditional', null, undefined, 'real');
    expect(result).toBe('base real');
  });

  it('handles array and object inputs', () => {
    const result = cn(['a', 'b'], { c: true, d: false });
    expect(result).toBe('a b c');
  });

  it('returns empty string for no args', () => {
    const result = cn();
    expect(result).toBe('');
  });
});