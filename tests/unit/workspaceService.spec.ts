import { describe, expect, test, vi } from 'vitest';

import { sortNewestFirst, toMillis } from '@/services/workspaceService';

vi.mock('@/services/apiClient', () => ({
  auth: { currentUser: null },
  apiRequest: vi.fn()
}));

describe('workspaceService sorting helpers', () => {
  test('extracts milliseconds from Date, number, ISO string, Firestore-like Timestamp, and invalid values', () => {
    expect(toMillis(new Date('2026-12-01T00:00:00Z'))).toBe(Date.parse('2026-12-01T00:00:00Z'));
    expect(toMillis('2026-12-01T00:00:00Z')).toBe(Date.parse('2026-12-01T00:00:00Z'));
    expect(toMillis(1700000000000)).toBe(1700000000000);
    expect(toMillis({ toMillis: () => 4200 })).toBe(4200);
    expect(toMillis('not-a-date')).toBe(0);
    expect(toMillis(null)).toBe(0);
    expect(toMillis(undefined)).toBe(0);
  });

  test('sorts records newest-first without mutating input array', () => {
    const input = [
      { id: 'old', submittedAt: '2026-01-01T00:00:00Z' },
      { id: 'newest', submittedAt: new Date('2026-12-01T00:00:00Z') },
      { id: 'pending', submittedAt: null },
      { id: 'middle', submittedAt: '2026-06-01T00:00:00Z' }
    ];
    const sorted = sortNewestFirst(input, (item) => item.submittedAt);

    expect(sorted.map((item) => item.id)).toEqual(['newest', 'middle', 'old', 'pending']);
    expect(input.map((item) => item.id)).toEqual(['old', 'newest', 'pending', 'middle']);
  });
});
