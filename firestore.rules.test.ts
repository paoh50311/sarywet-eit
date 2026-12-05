/**
 * Security Rules Specification Verification Cases (Dirty Dozen)
 * Run against Firebase Emulator if @firebase/rules-unit-testing is installed.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  actor: { uid: string | null; email_verified?: boolean };
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated read of NRC card',
    actor: { uid: null },
    operation: 'get',
    path: '/users/alice-uid/nrcCards/card-1',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Cross-tenant PII profile read',
    actor: { uid: 'bob-uid', email_verified: true },
    operation: 'get',
    path: '/users/alice-uid/private/profile',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Cross-tenant NRC collection list scrape',
    actor: { uid: 'bob-uid', email_verified: true },
    operation: 'list',
    path: '/users/alice-uid/nrcCards',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Unverified email write attempt',
    actor: { uid: 'alice-uid', email_verified: false },
    operation: 'create',
    path: '/users/alice-uid/notes/note-1',
    payload: { ownerId: 'alice-uid', title: 'Test', content: 'Hi', category: 'personal', pinned: false },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Identity spoofing on create',
    actor: { uid: 'alice-uid', email_verified: true },
    operation: 'create',
    path: '/users/alice-uid/notes/note-2',
    payload: { ownerId: 'bob-uid', title: 'Spoof', content: 'x', category: 'personal', pinned: false },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Owner takeover on update',
    actor: { uid: 'alice-uid', email_verified: true },
    operation: 'update',
    path: '/users/alice-uid/notes/note-1',
    payload: { ownerId: 'bob-uid' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Shadow / ghost field injection (isAdmin)',
    actor: { uid: 'alice-uid', email_verified: true },
    operation: 'update',
    path: '/users/alice-uid/nrcCards/card-1',
    payload: { isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Path ID poisoning (>128 chars)',
    actor: { uid: 'alice-uid', email_verified: true },
    operation: 'create',
    path: `/users/alice-uid/notes/${'a'.repeat(140)}`,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Client timestamp forgery on create',
    actor: { uid: 'alice-uid', email_verified: true },
    operation: 'create',
    path: '/users/alice-uid/notes/note-3',
    payload: { ownerId: 'alice-uid', title: 'Fake time', content: '', category: 'personal', pinned: false, createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Immutable createdAt mutation on update',
    actor: { uid: 'alice-uid', email_verified: true },
    operation: 'update',
    path: '/users/alice-uid/notes/note-1',
    payload: { createdAt: '2025-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Denial-of-wallet note overflow (>5000 chars)',
    actor: { uid: 'alice-uid', email_verified: true },
    operation: 'create',
    path: '/users/alice-uid/notes/note-4',
    payload: { ownerId: 'alice-uid', title: 'Huge', content: 'x'.repeat(5001), category: 'personal', pinned: false },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Orphaned household member write',
    actor: { uid: 'alice-uid', email_verified: true },
    operation: 'create',
    path: '/users/alice-uid/households/missing-hh/members/m-1',
    payload: { ownerId: 'alice-uid', householdId: 'other-hh', fullName: 'Orphan' },
    expected: 'PERMISSION_DENIED',
  },
];
