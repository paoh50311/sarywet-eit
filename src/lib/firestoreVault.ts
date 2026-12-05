import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from './firebase';
import type {
  DocumentCategory,
  HouseholdMember,
  HouseholdRecord,
  NoteCategory,
  NrcCardType,
  NrcRecord,
  PrivateNote,
  VaultDocument,
  VaultSettings,
} from '../types/vault';

const ID_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;

function clampStr(val: string | undefined | null, maxLen: number): string {
  const s = (val ?? '').toString().trim();
  return s.length > maxLen ? s.slice(0, maxLen) : s;
}

function clampNonEmpty(val: string | undefined | null, fallback: string, maxLen: number): string {
  const s = clampStr(val, maxLen);
  return s.length > 0 ? s : fallback.slice(0, maxLen);
}

function safeId(raw: string, prefix: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
  if (ID_PATTERN.test(cleaned)) return cleaned;
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function tsToIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string' && value.length > 0) return value;
  return new Date().toISOString();
}

function isSafePortraitPath(url: string | undefined): string {
  if (!url) return '';
  // Never write base64 data URLs to Firestore (1MB limit)
  if (url.startsWith('data:')) return '';
  return clampStr(url, 300);
}

const VALID_CARD_TYPES = new Set<NrcCardType>(['citizen', 'associate', 'naturalized']);
const VALID_DOC_CATS = new Set<DocumentCategory>([
  'nrc',
  'household',
  'passport',
  'license',
  'certificate',
  'other',
]);
const VALID_NOTE_CATS = new Set<NoteCategory>([
  'personal',
  'travel',
  'emergency',
  'document',
  'other',
]);

const VALID_LANGS = new Set(['my', 'en', 'blk', 'shn']);
function safeLang(val: unknown): VaultSettings['language'] {
  if (typeof val === 'string' && VALID_LANGS.has(val)) {
    return val as VaultSettings['language'];
  }
  return 'my';
}

export async function ensureUserAccount(
  user: User,
  defaults: VaultSettings
): Promise<VaultSettings> {
  const uid = user.uid;
  const userPath = `users/${uid}`;
  const userRef = doc(db, 'users', uid);

  let loadedSettings: VaultSettings = { ...defaults };

  try {
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      await setDoc(userRef, {
        ownerId: uid,
        language: safeLang(defaults.language),
        theme: defaults.theme === 'dark' ? 'dark' : 'light',
        privacyMasked: Boolean(defaults.privacyMasked),
        pinHash: clampStr(defaults.pinHash ?? '', 128),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const data = snap.data();
      loadedSettings = {
        ...defaults,
        language: safeLang(data.language),
        theme: data.theme === 'dark' ? 'dark' : 'light',
        privacyMasked: Boolean(data.privacyMasked),
        pinHash: typeof data.pinHash === 'string' && data.pinHash.length > 0 ? data.pinHash : null,
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }

  // Upsert isolated PII profile document
  const profilePath = `users/${uid}/private/profile`;
  const profileRef = doc(db, 'users', uid, 'private', 'profile');
  try {
    const pSnap = await getDoc(profileRef);
    const email = clampStr(user.email, 254);
    const displayName = clampStr(user.displayName, 120);
    const photoUrl = clampStr(user.photoURL, 500);
    if (!pSnap.exists()) {
      await setDoc(profileRef, {
        ownerId: uid,
        email,
        displayName,
        photoUrl,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const prev = pSnap.data();
      if (
        prev.email !== email ||
        prev.displayName !== displayName ||
        prev.photoUrl !== photoUrl
      ) {
        await updateDoc(profileRef, {
          email,
          displayName,
          photoUrl,
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, profilePath);
  }

  return loadedSettings;
}

export async function saveUserSettingsCloud(
  uid: string,
  settings: VaultSettings
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      language: safeLang(settings.language),
      theme: settings.theme === 'dark' ? 'dark' : 'light',
      privacyMasked: Boolean(settings.privacyMasked),
      pinHash: clampStr(settings.pinHash ?? '', 128),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function loadCloudVault(uid: string): Promise<{
  nrcs: NrcRecord[];
  households: HouseholdRecord[];
  notes: PrivateNote[];
  docs: VaultDocument[];
}> {
  const nrcPath = `users/${uid}/nrcCards`;
  const hhPath = `users/${uid}/households`;
  const notesPath = `users/${uid}/notes`;
  const docsPath = `users/${uid}/documentMeta`;

  let nrcs: NrcRecord[] = [];
  let households: HouseholdRecord[] = [];
  let notes: PrivateNote[] = [];
  let docs: VaultDocument[] = [];

  try {
    const nrcSnap = await getDocs(
      query(collection(db, nrcPath), where('ownerId', '==', uid), limit(50))
    );
    nrcs = nrcSnap.docs
      .map((d) => {
        const data = d.data();
        const cardType: NrcCardType = VALID_CARD_TYPES.has(data.cardType)
          ? data.cardType
          : 'citizen';
        return {
          id: d.id,
          label: String(data.label ?? ''),
          fullName: String(data.fullName ?? ''),
          fullNameEn: String(data.fullNameEn ?? '') || undefined,
          nrcNumber: String(data.nrcNumber ?? ''),
          nrcNumberEn: String(data.nrcNumberEn ?? '') || undefined,
          cardType,
          fatherName: String(data.fatherName ?? ''),
          dateOfBirth: String(data.dateOfBirth ?? ''),
          race: String(data.race ?? ''),
          religion: String(data.religion ?? ''),
          bloodType: String(data.bloodType ?? ''),
          height: String(data.height ?? ''),
          occupation: String(data.occupation ?? ''),
          distinguishingMarks: String(data.distinguishingMarks ?? ''),
          address: String(data.address ?? ''),
          issueDate: String(data.issueDate ?? ''),
          serialNo: String(data.serialNo ?? '') || undefined,
          portraitUrl: String(data.portraitPath ?? '') || undefined,
          frontImageBlobId: String(data.frontImageBlobId ?? '') || undefined,
          backImageBlobId: String(data.backImageBlobId ?? '') || undefined,
          isPrimary: Boolean(data.isPrimary),
          isSample: Boolean(data.isSample),
          updatedAt: tsToIso(data.updatedAt),
        } satisfies NrcRecord;
      })
      .sort((a, b) => (b.isPrimary ? 1 : 0) - (a.isPrimary ? 1 : 0) || b.updatedAt.localeCompare(a.updatedAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, nrcPath);
  }

  try {
    const hhSnap = await getDocs(
      query(collection(db, hhPath), where('ownerId', '==', uid), limit(20))
    );
    const loadedHh: HouseholdRecord[] = [];
    for (const hDoc of hhSnap.docs) {
      const data = hDoc.data();
      const memPath = `users/${uid}/households/${hDoc.id}/members`;
      let members: HouseholdMember[] = [];
      try {
        const mSnap = await getDocs(
          query(collection(db, memPath), where('ownerId', '==', uid), limit(60))
        );
        members = mSnap.docs
          .map((m) => {
            const md = m.data();
            return {
              id: m.id,
              fullName: String(md.fullName ?? ''),
              relationship: String(md.relationship ?? ''),
              gender: (md.gender === 'မ' ? 'မ' : 'ကျား') as 'ကျား' | 'မ',
              dateOfBirth: String(md.dateOfBirth ?? ''),
              fatherName: String(md.fatherName ?? ''),
              motherName: String(md.motherName ?? ''),
              raceReligion: String(md.raceReligion ?? ''),
              nrcNumber: String(md.nrcNumber ?? ''),
              occupation: String(md.occupation ?? ''),
              notes: String(md.notes ?? ''),
              _sort: typeof md.sortOrder === 'number' ? md.sortOrder : 0,
            };
          })
          .sort((a, b) => a._sort - b._sort)
          .map(({ _sort: _ignored, ...rest }) => rest);
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, memPath);
      }

      loadedHh.push({
        id: hDoc.id,
        title: String(data.title ?? ''),
        serialNumber: String(data.serialNumber ?? ''),
        householdCode: String(data.householdCode ?? ''),
        issuingOffice: String(data.issuingOffice ?? ''),
        region: String(data.region ?? ''),
        township: String(data.township ?? ''),
        wardOrVillage: String(data.wardOrVillage ?? ''),
        streetAddress: String(data.streetAddress ?? ''),
        houseNumber: String(data.houseNumber ?? ''),
        issueDate: String(data.issueDate ?? ''),
        frontPageBlobId: String(data.frontPageBlobId ?? '') || undefined,
        backPageBlobId: String(data.backPageBlobId ?? '') || undefined,
        frontPageName: String(data.frontPageName ?? '') || undefined,
        backPageName: String(data.backPageName ?? '') || undefined,
        frontPageMime: String(data.frontPageMime ?? '') || undefined,
        backPageMime: String(data.backPageMime ?? '') || undefined,
        isSample: Boolean(data.isSample),
        members,
        updatedAt: tsToIso(data.updatedAt),
      });
    }
    households = loadedHh.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, hhPath);
  }

  try {
    const nSnap = await getDocs(
      query(collection(db, notesPath), where('ownerId', '==', uid), limit(100))
    );
    notes = nSnap.docs
      .map((d) => {
        const data = d.data();
        const category: NoteCategory = VALID_NOTE_CATS.has(data.category)
          ? data.category
          : 'personal';
        return {
          id: d.id,
          title: String(data.title ?? ''),
          content: String(data.content ?? ''),
          category,
          pinned: Boolean(data.pinned),
          createdAt: tsToIso(data.createdAt),
          updatedAt: tsToIso(data.updatedAt),
        } satisfies PrivateNote;
      })
      .sort(
        (a, b) =>
          (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) ||
          b.updatedAt.localeCompare(a.updatedAt)
      );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, notesPath);
  }

  try {
    const dSnap = await getDocs(
      query(collection(db, docsPath), where('ownerId', '==', uid), limit(60))
    );
    docs = dSnap.docs
      .map((d) => {
        const data = d.data();
        const category: DocumentCategory = VALID_DOC_CATS.has(data.category)
          ? data.category
          : 'other';
        const summary = String(data.summary ?? '');
        const keyPoints = Array.isArray(data.keyPoints)
          ? data.keyPoints.map((x) => String(x))
          : [];
        const warnings = Array.isArray(data.warnings)
          ? data.warnings.map((x) => String(x))
          : [];
        const suggestedQuestions = Array.isArray(data.suggestedQuestions)
          ? data.suggestedQuestions.map((x) => String(x))
          : [];
        const fieldLines = Array.isArray(data.fieldLines)
          ? data.fieldLines.map((x) => String(x))
          : [];
        const extractedFields = fieldLines
          .map((line) => {
            const sep = line.indexOf('::');
            if (sep === -1) return { label: 'Info', value: line };
            return { label: line.slice(0, sep), value: line.slice(sep + 2) };
          })
          .filter((f) => f.value.length > 0);

        const hasAnalysis = summary.length > 0 || keyPoints.length > 0 || extractedFields.length > 0;
        return {
          id: d.id,
          blobId: String(data.blobId ?? ''),
          fileName: String(data.fileName ?? ''),
          mimeType: String(data.mimeType ?? 'application/octet-stream'),
          sizeBytes: typeof data.sizeBytes === 'number' ? data.sizeBytes : 0,
          title: String(data.title ?? ''),
          category,
          notes: String(data.notes ?? ''),
          uploadedAt: tsToIso(data.createdAt),
          analysis: hasAnalysis
            ? {
                title: String(data.title ?? ''),
                category,
                summary,
                keyPoints,
                extractedFields,
                warnings,
                suggestedQuestions,
                analyzedAt: tsToIso(data.updatedAt),
              }
            : undefined,
          qaHistory: [],
        } satisfies VaultDocument;
      })
      .sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, docsPath);
  }

  return { nrcs, households, notes, docs };
}

export async function saveNrcCloud(uid: string, record: NrcRecord): Promise<void> {
  const id = safeId(record.id, 'nrc');
  const path = `users/${uid}/nrcCards/${id}`;
  const ref = doc(db, 'users', uid, 'nrcCards', id);
  const cardType: NrcCardType = VALID_CARD_TYPES.has(record.cardType)
    ? record.cardType
    : 'citizen';

  const mutableFields = {
    label: clampStr(record.label, 80),
    fullName: clampNonEmpty(record.fullName, 'အမည်မသိ', 160),
    fullNameEn: clampStr(record.fullNameEn, 160),
    nrcNumber: clampNonEmpty(record.nrcNumber, '—', 80),
    nrcNumberEn: clampStr(record.nrcNumberEn, 80),
    cardType,
    fatherName: clampStr(record.fatherName, 160),
    dateOfBirth: clampStr(record.dateOfBirth, 40),
    race: clampStr(record.race, 80),
    religion: clampStr(record.religion, 80),
    bloodType: clampStr(record.bloodType, 20),
    height: clampStr(record.height, 40),
    occupation: clampStr(record.occupation, 120),
    distinguishingMarks: clampStr(record.distinguishingMarks, 200),
    address: clampStr(record.address, 400),
    issueDate: clampStr(record.issueDate, 40),
    serialNo: clampStr(record.serialNo, 60),
    portraitPath: isSafePortraitPath(record.portraitUrl),
    frontImageBlobId: clampStr(record.frontImageBlobId, 128),
    backImageBlobId: clampStr(record.backImageBlobId, 128),
    isPrimary: Boolean(record.isPrimary),
    isSample: Boolean(record.isSample),
    updatedAt: serverTimestamp(),
  };

  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, mutableFields);
    } else {
      await setDoc(ref, {
        ownerId: uid,
        ...mutableFields,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteNrcCloud(uid: string, cardId: string): Promise<void> {
  const path = `users/${uid}/nrcCards/${cardId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'nrcCards', cardId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function setPrimaryNrcCloud(
  uid: string,
  allIds: string[],
  primaryId: string
): Promise<void> {
  const path = `users/${uid}/nrcCards`;
  try {
    const batch = writeBatch(db);
    for (const id of allIds) {
      batch.update(doc(db, 'users', uid, 'nrcCards', id), {
        isPrimary: id === primaryId,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveHouseholdCloud(
  uid: string,
  record: HouseholdRecord,
  previousMemberIds: string[] = []
): Promise<void> {
  const hhId = safeId(record.id, 'hh');
  const hhPath = `users/${uid}/households/${hhId}`;
  const hhRef = doc(db, 'users', uid, 'households', hhId);

  const mutableHeader = {
    title: clampNonEmpty(record.title, 'အိမ်ထောင်စုစာရင်း', 160),
    serialNumber: clampStr(record.serialNumber, 120),
    householdCode: clampStr(record.householdCode, 80),
    issuingOffice: clampStr(record.issuingOffice, 240),
    region: clampStr(record.region, 100),
    township: clampStr(record.township, 100),
    wardOrVillage: clampStr(record.wardOrVillage, 120),
    streetAddress: clampStr(record.streetAddress, 160),
    houseNumber: clampStr(record.houseNumber, 80),
    issueDate: clampStr(record.issueDate, 40),
    frontPageBlobId: clampStr(record.frontPageBlobId, 128),
    backPageBlobId: clampStr(record.backPageBlobId, 128),
    frontPageName: clampStr(record.frontPageName, 180),
    backPageName: clampStr(record.backPageName, 180),
    frontPageMime: clampStr(record.frontPageMime, 120),
    backPageMime: clampStr(record.backPageMime, 120),
    isSample: Boolean(record.isSample),
    updatedAt: serverTimestamp(),
  };

  // Write parent household first so Master Gate exists() passes on members
  try {
    const existing = await getDoc(hhRef);
    if (existing.exists()) {
      await updateDoc(hhRef, mutableHeader);
    } else {
      await setDoc(hhRef, {
        ownerId: uid,
        ...mutableHeader,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, hhPath);
  }

  // Sync members subcollection
  const memColPath = `users/${uid}/households/${hhId}/members`;
  try {
    const currentSnap = await getDocs(
      query(collection(db, memColPath), where('ownerId', '==', uid), limit(60))
    );
    const existingIds = new Set<string>([
      ...previousMemberIds,
      ...currentSnap.docs.map((d) => d.id),
    ]);
    const nextIds = new Set<string>();

    const batch = writeBatch(db);
    record.members.slice(0, 60).forEach((m, index) => {
      const mId = safeId(m.id, 'm');
      nextIds.add(mId);
      const mRef = doc(db, 'users', uid, 'households', hhId, 'members', mId);
      const mutableMember = {
        fullName: clampNonEmpty(m.fullName, 'အမည်မသိ', 160),
        relationship: clampStr(m.relationship, 80),
        gender: m.gender === 'မ' ? 'မ' : 'ကျား',
        dateOfBirth: clampStr(m.dateOfBirth, 40),
        fatherName: clampStr(m.fatherName, 160),
        motherName: clampStr(m.motherName, 160),
        raceReligion: clampStr(m.raceReligion, 100),
        nrcNumber: clampStr(m.nrcNumber, 80),
        occupation: clampStr(m.occupation, 120),
        notes: clampStr(m.notes, 200),
        sortOrder: index,
        updatedAt: serverTimestamp(),
      };
      if (currentSnap.docs.some((d) => d.id === mId)) {
        batch.update(mRef, mutableMember);
      } else {
        batch.set(mRef, {
          ownerId: uid,
          householdId: hhId,
          ...mutableMember,
          createdAt: serverTimestamp(),
        });
      }
    });

    for (const oldId of existingIds) {
      if (!nextIds.has(oldId) && currentSnap.docs.some((d) => d.id === oldId)) {
        batch.delete(doc(db, 'users', uid, 'households', hhId, 'members', oldId));
      }
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, memColPath);
  }
}

export async function deleteHouseholdCloud(uid: string, householdId: string): Promise<void> {
  const memColPath = `users/${uid}/households/${householdId}/members`;
  const hhPath = `users/${uid}/households/${householdId}`;
  try {
    const mSnap = await getDocs(
      query(collection(db, memColPath), where('ownerId', '==', uid), limit(60))
    );
    const batch = writeBatch(db);
    mSnap.docs.forEach((d) => batch.delete(d.ref));
    batch.delete(doc(db, 'users', uid, 'households', householdId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, hhPath);
  }
}

export async function saveNoteCloud(uid: string, note: PrivateNote): Promise<void> {
  const id = safeId(note.id, 'note');
  const path = `users/${uid}/notes/${id}`;
  const ref = doc(db, 'users', uid, 'notes', id);
  const category: NoteCategory = VALID_NOTE_CATS.has(note.category)
    ? note.category
    : 'personal';

  const mutable = {
    title: clampNonEmpty(note.title, 'မှတ်စု', 160),
    content: clampStr(note.content, 5000),
    category,
    pinned: Boolean(note.pinned),
    updatedAt: serverTimestamp(),
  };

  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, mutable);
    } else {
      await setDoc(ref, {
        ownerId: uid,
        ...mutable,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteNoteCloud(uid: string, noteId: string): Promise<void> {
  const path = `users/${uid}/notes/${noteId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'notes', noteId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveDocumentMetaCloud(
  uid: string,
  docItem: VaultDocument
): Promise<void> {
  const id = safeId(docItem.id, 'doc');
  const path = `users/${uid}/documentMeta/${id}`;
  const ref = doc(db, 'users', uid, 'documentMeta', id);
  const category: DocumentCategory = VALID_DOC_CATS.has(docItem.category)
    ? docItem.category
    : 'other';

  const keyPoints = (docItem.analysis?.keyPoints ?? [])
    .slice(0, 15)
    .map((s) => clampStr(s, 480))
    .filter(Boolean);
  const warnings = (docItem.analysis?.warnings ?? [])
    .slice(0, 10)
    .map((s) => clampStr(s, 480))
    .filter(Boolean);
  const suggestedQuestions = (docItem.analysis?.suggestedQuestions ?? [])
    .slice(0, 6)
    .map((s) => clampStr(s, 400))
    .filter(Boolean);
  const fieldLines = (docItem.analysis?.extractedFields ?? [])
    .slice(0, 40)
    .map((f) => clampStr(`${clampStr(f.label, 120)}::${clampStr(f.value, 350)}`, 490))
    .filter(Boolean);

  const mutable = {
    title: clampNonEmpty(docItem.title, docItem.fileName || 'Document', 180),
    category,
    notes: clampStr(docItem.notes, 1000),
    summary: clampStr(docItem.analysis?.summary, 3000),
    keyPoints,
    warnings,
    suggestedQuestions,
    fieldLines,
    updatedAt: serverTimestamp(),
  };

  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, mutable);
    } else {
      await setDoc(ref, {
        ownerId: uid,
        blobId: clampNonEmpty(docItem.blobId, id, 128),
        fileName: clampNonEmpty(docItem.fileName, 'document', 200),
        mimeType: clampNonEmpty(docItem.mimeType, 'application/octet-stream', 140),
        sizeBytes: Math.max(0, Math.min(45_000_000, Math.round(docItem.sizeBytes || 0))),
        ...mutable,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteDocumentMetaCloud(uid: string, docId: string): Promise<void> {
  const path = `users/${uid}/documentMeta/${docId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'documentMeta', docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
