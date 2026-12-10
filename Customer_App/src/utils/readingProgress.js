import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  getReadingProgress as getReadingProgressApi,
  saveReadingProgress as saveReadingProgressApi,
} from '../services/api';

const READING_PROGRESS_KEY_PREFIX = '@bookbazar/reading-progress/v2:';
const pendingProgressWrites = new Map();
const pendingProgressPreparations = new Set();
const statusSnapshots = new Map();
const loadedAccountScopes = new Set();
const accountLoadTimestamps = new Map();
const accountLoadAttemptTimestamps = new Map();
const accountLoadRequests = new Map();
const readingProgressListeners = new Set();
let activeAccountScope = null;
let accountGeneration = 0;
let activeReadingProgressByBook = {};
const UNKNOWN_STATUS = Object.freeze({ status: 'loading', progress: null });

const notifyReadingProgress = () => {
  readingProgressListeners.forEach(listener => listener());
};

const makeStatusSnapshot = record => ({
  status: record?.completed
    ? 'completed'
    : record?.startedAt || record?.lastReadAt
      ? 'started'
      : 'not_started',
  progress: record || null,
});

const progressTimestamp = record => (
  Date.parse(record?.positionUpdatedAt || record?.lastReadAt || record?.startedAt || '') || 0
);

export const subscribeReadingProgress = listener => {
  readingProgressListeners.add(listener);
  return () => readingProgressListeners.delete(listener);
};

export const resetActiveReadingAccount = () => {
  accountGeneration += 1;
  activeAccountScope = null;
  activeReadingProgressByBook = {};
  notifyReadingProgress();
};

export const getReadingProgressSnapshot = () => activeReadingProgressByBook;

export const getReadingStatusSnapshot = bookId => {
  if (!activeAccountScope) return UNKNOWN_STATUS;
  const key = `${activeAccountScope}:${String(bookId)}`;
  const snapshot = statusSnapshots.get(key);
  if (snapshot) return snapshot;
  return loadedAccountScopes.has(activeAccountScope)
    ? UNKNOWN_STATUS_NOT_STARTED
    : UNKNOWN_STATUS;
};

const UNKNOWN_STATUS_NOT_STARTED = Object.freeze({
  status: 'not_started',
  progress: null,
});

const publishProgressMap = (
  accountScope,
  progressByBook,
  { loaded = true, activate = true } = {}
) => {
  if (activate) {
    const accountChanged = activeAccountScope !== accountScope;
    activeAccountScope = accountScope;
    const nextProgress = { ...progressByBook };
    if (!accountChanged) {
      Object.entries(activeReadingProgressByBook).forEach(([bookId, currentRecord]) => {
        if (
          nextProgress[bookId] &&
          progressTimestamp(currentRecord) > progressTimestamp(nextProgress[bookId])
        ) {
          nextProgress[bookId] = currentRecord;
        }
      });
    }
    activeReadingProgressByBook = nextProgress;
  }
  Object.entries(progressByBook).forEach(([bookId, record]) => {
    statusSnapshots.set(`${accountScope}:${bookId}`, makeStatusSnapshot(record));
  });
  if (loaded) {
    loadedAccountScopes.add(accountScope);
    accountLoadTimestamps.set(accountScope, Date.now());
  }
  if (activate || activeAccountScope === accountScope) notifyReadingProgress();
};

const getBookId = book => String(book?.id || book?.bookId || book?._id || book?.title || 'book');

const getAccountScope = async token => {
  try {
    const rawUser = await AsyncStorage.getItem('@bookbazar/user');
    const user = rawUser ? JSON.parse(rawUser) : null;
    const userId = user?.id || user?._id || user?.email;
    if (userId) return `user-${String(userId).toLowerCase()}`;
  } catch (error) {
    console.warn('[ReadingProgress] Unable to read the current account identity.', error);
  }

  if (token) {
    let hash = 0;
    for (let index = 0; index < token.length; index += 1) {
      hash = (hash * 31 + token.charCodeAt(index)) % 2147483647;
    }
    return `session-${hash.toString(36)}`;
  }

  return 'guest';
};

const getStoragePrefix = accountScope => (
  `${READING_PROGRESS_KEY_PREFIX}${encodeURIComponent(accountScope)}:`
);

const getStorageKey = (accountScope, bookId) => (
  `${getStoragePrefix(accountScope)}${encodeURIComponent(bookId)}`
);

const readCachedProgress = async (accountScope, bookId) => {
  const key = getStorageKey(accountScope, bookId);
  const stored = await AsyncStorage.getItem(key);
  if (!stored) return null;
  try {
    return JSON.parse(stored);
  } catch (error) {
    console.warn('[ReadingProgress] Ignoring invalid cached progress.', { bookId, error });
    return null;
  }
};

const writeCachedProgress = async (accountScope, bookId, record) => {
  await AsyncStorage.setItem(getStorageKey(accountScope, bookId), JSON.stringify(record));
};

const getRemoteRecord = response => response?.data || response || null;

const getPositionPayload = record => ({
  progress: Number(record.progress) || 0,
  ...(record.page ? { page: Number(record.page) } : {}),
  ...(record.totalPages ? { totalPages: Number(record.totalPages) } : {}),
  ...(record.cfi ? { cfi: record.cfi } : {}),
  ...(record.chapter ? { chapter: Number(record.chapter) } : {}),
  ...(record.sectionCount ? { sectionCount: Number(record.sectionCount) } : {}),
  completed: Boolean(record.completed),
  positionUpdatedAt: record.positionUpdatedAt || record.lastReadAt || new Date().toISOString(),
});

const syncCachedRecord = async (record, accountScope, token) => {
  if (!token) return record;
  try {
    const response = await saveReadingProgressApi(token, record.bookId, getPositionPayload(record));
    const remoteRecord = getRemoteRecord(response);
    const syncedRecord = {
      ...record,
      ...(remoteRecord && typeof remoteRecord === 'object' ? remoteRecord : {}),
      bookId: String(remoteRecord?.bookId || record.bookId),
      bookTitle: record.bookTitle || '',
      author: record.author || '',
      image: record.image || '',
      language: record.language || '',
      pendingSync: false,
    };
    await writeCachedProgress(accountScope, record.bookId, syncedRecord);
    return syncedRecord;
  } catch (error) {
    console.warn('[ReadingProgress] Progress sync is pending until the server is reachable.', {
      bookId: record.bookId,
      message: error?.message || 'Unknown error',
    });
    return record;
  }
};

export const getReadingProgressKey = (book, accountScope = 'guest') => (
  getStorageKey(accountScope, getBookId(book))
);

export const saveReadingProgress = (book, position, tokenOverride) => {
  const generationAtStart = accountGeneration;
  const preparation = (async () => {
    const bookId = getBookId(book);
    const token = tokenOverride || await AsyncStorage.getItem('@bookbazar/auth-token');
    const accountScope = await getAccountScope(token);
    if (generationAtStart === accountGeneration && !activeAccountScope) {
      activeAccountScope = accountScope;
    }
    const key = getStorageKey(accountScope, bookId);
    const previousWrite = pendingProgressWrites.get(key) || Promise.resolve();
    const currentWrite = previousWrite.catch(() => {}).then(async () => {
      const currentProgress = await readCachedProgress(accountScope, bookId) || {};
      const now = new Date().toISOString();
      const record = {
        ...currentProgress,
        ...position,
        bookId,
        bookTitle: book?.title || currentProgress.bookTitle || '',
        author: book?.author || currentProgress.author || '',
        image: book?.image || currentProgress.image || '',
        language: book?.language || currentProgress.language || '',
        progress: Math.min(
          position?.completed ? 100 : 99.9,
          Math.max(0, Number(position?.progress) || 0)
        ),
        startedAt: currentProgress.startedAt || now,
        lastReadAt: now,
        positionUpdatedAt: position?.positionUpdatedAt || now,
        completed: Boolean(position?.completed),
        pendingSync: true,
      };

      await writeCachedProgress(accountScope, bookId, record);
      statusSnapshots.set(`${accountScope}:${bookId}`, makeStatusSnapshot(record));
      if (activeAccountScope === accountScope) {
        activeReadingProgressByBook = {
          ...activeReadingProgressByBook,
          [bookId]: record,
        };
        notifyReadingProgress();
      }
      const syncedRecord = await syncCachedRecord(record, accountScope, token);
      statusSnapshots.set(`${accountScope}:${bookId}`, makeStatusSnapshot(syncedRecord));
      if (activeAccountScope === accountScope) {
        activeReadingProgressByBook = {
          ...activeReadingProgressByBook,
          [bookId]: syncedRecord,
        };
        notifyReadingProgress();
      }
      return syncedRecord;
    });
    pendingProgressWrites.set(key, currentWrite);

    try {
      return await currentWrite;
    } finally {
      if (pendingProgressWrites.get(key) === currentWrite) {
        pendingProgressWrites.delete(key);
      }
    }
  })();
  pendingProgressPreparations.add(preparation);
  preparation.then(
    () => pendingProgressPreparations.delete(preparation),
    () => pendingProgressPreparations.delete(preparation)
  );
  return preparation;
};

const readAllCachedProgress = async accountScope => {
  const prefix = getStoragePrefix(accountScope);
  const keys = (await AsyncStorage.getAllKeys()).filter(key => key.startsWith(prefix));
  if (keys.length === 0) return {};

  const storedProgress = await AsyncStorage.getMany(keys);
  return Object.entries(storedProgress).reduce((progressByBook, [key, value]) => {
    if (!value) return progressByBook;
    try {
      const bookId = decodeURIComponent(key.slice(prefix.length));
      progressByBook[bookId] = JSON.parse(value);
    } catch (error) {
      console.warn('[ReadingProgress] Ignoring invalid cached progress.', { key, error });
    }
    return progressByBook;
  }, {});
};

const getRemoteProgressList = response => {
  const data = response?.data;
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.items)) return data.items;
  return [];
};

export const getAllReadingProgress = async (tokenOverride) => {
  const generationAtStart = accountGeneration;
  await Promise.allSettled([
    ...pendingProgressPreparations,
    ...pendingProgressWrites.values(),
  ]);
  const token = tokenOverride || await AsyncStorage.getItem('@bookbazar/auth-token');
  const accountScope = await getAccountScope(token);
  const canActivateAccount = () => generationAtStart === accountGeneration &&
    (!activeAccountScope || activeAccountScope === accountScope);
  if (canActivateAccount() && activeAccountScope !== accountScope) {
    activeAccountScope = accountScope;
    activeReadingProgressByBook = {};
    notifyReadingProgress();
  }
  const cachedProgress = await readAllCachedProgress(accountScope);
  publishProgressMap(accountScope, cachedProgress, {
    loaded: !token,
    activate: canActivateAccount(),
  });
  if (!token) {
    return cachedProgress;
  }

  let remoteProgress = {};
  let serverLoaded = false;
  try {
    const response = await getReadingProgressApi(token);
    serverLoaded = true;
    remoteProgress = getRemoteProgressList(response).reduce((records, record) => {
      const bookId = String(record.bookId || record.id || '');
      if (bookId) records[bookId] = record;
      return records;
    }, {});
  } catch (error) {
    console.warn('[ReadingProgress] Could not load progress from the server; using this account’s cached progress.', {
      message: error?.message || 'Unknown error',
    });
  }

  const latestCachedProgress = await readAllCachedProgress(accountScope);
  const allBookIds = new Set([...Object.keys(remoteProgress), ...Object.keys(latestCachedProgress)]);
  const progressByBook = {};
  for (const bookId of allBookIds) {
    const cachedRecord = latestCachedProgress[bookId];
    const remoteRecord = remoteProgress[bookId];
    let currentRecord = cachedRecord && (
      cachedRecord.pendingSync ||
      !remoteRecord ||
      progressTimestamp(cachedRecord) > progressTimestamp(remoteRecord)
    )
      ? cachedRecord
      : remoteRecord
        ? { ...cachedRecord, ...remoteRecord }
        : cachedRecord;

    if (cachedRecord?.pendingSync) {
      currentRecord = await syncCachedRecord(cachedRecord, accountScope, token);
    } else if (cachedRecord && remoteRecord && progressTimestamp(cachedRecord) > progressTimestamp(remoteRecord)) {
      currentRecord = await syncCachedRecord({ ...cachedRecord, pendingSync: true }, accountScope, token);
    }
    if (currentRecord) progressByBook[bookId] = currentRecord;
  }
  publishProgressMap(accountScope, progressByBook, {
    loaded: serverLoaded,
    activate: canActivateAccount(),
  });
  return progressByBook;
};

export const loadReadingProgress = async (tokenOverride, { force = false } = {}) => {
  const generationAtStart = accountGeneration;
  const token = tokenOverride || await AsyncStorage.getItem('@bookbazar/auth-token');
  const accountScope = await getAccountScope(token);
  if (generationAtStart !== accountGeneration) return {};
  if (activeAccountScope !== accountScope) {
    activeAccountScope = accountScope;
    activeReadingProgressByBook = {};
    notifyReadingProgress();
  }

  const lastLoadedAt = accountLoadTimestamps.get(accountScope) || 0;
  if (!force && loadedAccountScopes.has(accountScope) && Date.now() - lastLoadedAt < 60_000) {
    return readAllCachedProgress(accountScope);
  }
  const lastAttemptAt = accountLoadAttemptTimestamps.get(accountScope) || 0;
  if (!force && Date.now() - lastAttemptAt < 15_000) {
    return readAllCachedProgress(accountScope);
  }

  const pendingRequest = accountLoadRequests.get(accountScope);
  if (pendingRequest) return pendingRequest;

  accountLoadAttemptTimestamps.set(accountScope, Date.now());
  const request = getAllReadingProgress(token).finally(() => {
    if (accountLoadRequests.get(accountScope) === request) {
      accountLoadRequests.delete(accountScope);
    }
  });
  accountLoadRequests.set(accountScope, request);
  return request;
};

export const getReadingProgressForBook = async (book, tokenOverride) => {
  const progressByBook = await loadReadingProgress(tokenOverride);
  return progressByBook[getBookId(book)] || null;
};

export const getProgressPercent = progress => {
  const value = Number(progress?.progress);
  if (!Number.isFinite(value) || value <= 0) return 0;
  const max = progress?.completed ? 100 : 99.9;
  return Math.min(max, Math.max(0, Math.round(value * 10) / 10));
};
