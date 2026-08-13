export interface HistoryItem {
  id?: number;
  code: string;
  title: string;
  count?: number;
  timestamp?: number;
}

export const setStorageItem = <T>(key: string, value: T): void => {
  try {
    const serializedValue = JSON.stringify(value);
    localStorage.setItem(key, serializedValue);
  } catch (error) {
    console.error('Error saving to localStorage', error);
  }
};

export const getStorageItem = <T>(key: string): T | null => {
  try {
    const serializedValue = localStorage.getItem(key);
    if (!serializedValue) return null;
    return JSON.parse(serializedValue) as T;
  } catch (error) {
    console.error('Error reading from localStorage', error);
    return null;
  }
};

export const removeStorageItem = (key: string): void => {
  try {
    localStorage.removeItem(key);
  } catch (error) {
    console.error('Error removing from localStorage', error);
  }
};

// Default items matching the design screenshot
export const DEFAULT_LAST_SEARCHED: HistoryItem[] = [
  { id: 6, code: 'DWG-8921', title: 'Reactor Layout' },
  { id: 3, code: 'DWG-1045', title: 'Piping Diagram' },
  { id: 10, code: 'DWG-3320', title: 'HVAC Floor 2' },
];

export const DEFAULT_LAST_VIEWED: HistoryItem[] = [
  { id: 6, code: 'DWG-5512', title: 'Main Assembly' },
  { id: 4, code: 'DOC-9011', title: 'Maintenance Log' },
];

export const DEFAULT_MOST_SEARCHED: HistoryItem[] = [
  { id: 9, code: 'DWG-1000', title: 'Site Master Plan', count: 124 },
  { id: 8, code: 'DWG-2000', title: 'Electrical Grid', count: 98 },
  { id: 5, code: 'SPEC-400', title: 'Steel Requirements', count: 76 },
];

const SEARCHED_STORAGE_KEY = 'resonac_last_searched_items';
const VIEWED_STORAGE_KEY = 'resonac_last_viewed_items';
const SEARCH_COUNTS_STORAGE_KEY = 'resonac_search_counts';

/**
 * Gets the list of recently searched items.
 */
export const getLastSearchedItems = (): HistoryItem[] => {
  const items = getStorageItem<HistoryItem[]>(SEARCHED_STORAGE_KEY);
  if (!items || items.length === 0) {
    return DEFAULT_LAST_SEARCHED;
  }
  return items;
};

/**
 * Records a new search term / item into recent search history and search counts.
 */
export const recordSearchItem = (queryOrItem: string | HistoryItem): void => {
  try {
    let newItem: HistoryItem;
    if (typeof queryOrItem === 'string') {
      const q = queryOrItem.trim();
      if (!q) return;
      newItem = { code: q, title: q, timestamp: Date.now() };
    } else {
      newItem = { ...queryOrItem, timestamp: Date.now() };
    }

    // 1. Update Recent Searched Items list
    const current = getStorageItem<HistoryItem[]>(SEARCHED_STORAGE_KEY) || DEFAULT_LAST_SEARCHED;
    const filtered = current.filter(item => item.code.toLowerCase() !== newItem.code.toLowerCase());
    const updated = [newItem, ...filtered].slice(0, 10);
    setStorageItem(SEARCHED_STORAGE_KEY, updated);

    // 2. Update Search Counts for Most Searched
    const counts = getStorageItem<Record<string, { item: HistoryItem; count: number }>>(SEARCH_COUNTS_STORAGE_KEY) || {};
    const key = newItem.code.toLowerCase();
    const existing = counts[key];
    counts[key] = {
      item: newItem,
      count: (existing?.count || 0) + 1
    };
    setStorageItem(SEARCH_COUNTS_STORAGE_KEY, counts);
  } catch (err) {
    console.error('Error recording search item:', err);
  }
};

/**
 * Gets the list of recently viewed documents.
 */
export const getLastViewedItems = (): HistoryItem[] => {
  const items = getStorageItem<HistoryItem[]>(VIEWED_STORAGE_KEY);
  if (!items || items.length === 0) {
    return DEFAULT_LAST_VIEWED;
  }
  return items;
};

/**
 * Records a viewed document into history.
 */
export const recordViewedDocument = (doc: { id: number; code?: string; document?: string; title: string }): void => {
  try {
    const docCode = doc.code || doc.document || `DOC-${doc.id}`;
    const newItem: HistoryItem = {
      id: doc.id,
      code: docCode,
      title: doc.title,
      timestamp: Date.now(),
    };

    const current = getStorageItem<HistoryItem[]>(VIEWED_STORAGE_KEY) || DEFAULT_LAST_VIEWED;
    const filtered = current.filter(item => item.id !== newItem.id && item.code.toLowerCase() !== newItem.code.toLowerCase());
    const updated = [newItem, ...filtered].slice(0, 10);
    setStorageItem(VIEWED_STORAGE_KEY, updated);
  } catch (err) {
    console.error('Error recording viewed document:', err);
  }
};

/**
 * Gets top most searched items.
 */
export const getMostSearchedItems = (): HistoryItem[] => {
  try {
    const countsMap = getStorageItem<Record<string, { item: HistoryItem; count: number }>>(SEARCH_COUNTS_STORAGE_KEY);
    if (!countsMap || Object.keys(countsMap).length === 0) {
      return DEFAULT_MOST_SEARCHED;
    }

    const sortedFromCounts: HistoryItem[] = Object.values(countsMap)
      .sort((a, b) => b.count - a.count)
      .map(entry => ({ ...entry.item, count: entry.count }));

    // Merge with defaults if counts are few
    const combined: HistoryItem[] = [...sortedFromCounts];
    DEFAULT_MOST_SEARCHED.forEach(defItem => {
      if (!combined.some(c => c.code.toLowerCase() === defItem.code.toLowerCase())) {
        combined.push(defItem);
      }
    });

    return combined.slice(0, 5);
  } catch (err) {
    console.error('Error getting most searched items:', err);
    return DEFAULT_MOST_SEARCHED;
  }
};
