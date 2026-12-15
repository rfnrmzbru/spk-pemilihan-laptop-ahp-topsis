/**
 * LocalStorage persistence and JSON dataset validation helpers for laptop alternatives.
 */

export const STORAGE_KEY = 'spk_laptop_alternatives_v1';

/**
 * Loads saved alternatives from localStorage, falling back to default dataset.
 * @param {Array} defaultLaptops
 * @returns {Array}
 */
export function loadLaptops(defaultLaptops) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return defaultLaptops;
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return defaultLaptops;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length >= 2) {
      return parsed;
    }
    return defaultLaptops;
  } catch {
    return defaultLaptops;
  }
}

/**
 * Persists alternatives array to localStorage.
 * @param {Array} laptops
 */
export function saveLaptops(laptops) {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(laptops));
    }
  } catch {
    // Ignore storage quota or private mode failures
  }
}

/**
 * Removes saved alternatives from localStorage.
 */
export function resetLaptopsStorage() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

/**
 * Validates an imported JSON dataset against the configured criteria list.
 * @param {unknown} data
 * @param {Array<{ id: string, nama: string }>} criteria
 * @returns {{ valid: boolean, error?: string, laptops?: Array }}
 */
export function validateLaptopDataset(data, criteria) {
  if (!Array.isArray(data) || data.length < 2) {
    return {
      valid: false,
      error: 'Dataset JSON harus berupa array dengan minimal 2 unit laptop.',
    };
  }

  const seenIds = new Set();
  const normalized = [];

  for (let i = 0; i < data.length; i += 1) {
    const item = data[i];
    if (!item || typeof item !== 'object') {
      return { valid: false, error: `Entri ke-${i + 1} bukan objek yang valid.` };
    }

    const id = typeof item.id === 'string' ? item.id.trim() : '';
    const nama = typeof item.nama === 'string' ? item.nama.trim() : '';
    const segmen = typeof item.segmen === 'string' ? item.segmen.trim() : '';
    const spesifikasiRingkas =
      typeof item.spesifikasiRingkas === 'string' ? item.spesifikasiRingkas.trim() : '';

    if (!id || !nama || !segmen) {
      return {
        valid: false,
        error: `Entri ke-${i + 1} wajib memiliki field string "id", "nama", dan "segmen".`,
      };
    }

    if (seenIds.has(id)) {
      return {
        valid: false,
        error: `Ditemukan ID duplikat "${id}" pada entri ke-${i + 1}.`,
      };
    }
    seenIds.add(id);

    if (!item.nilai || typeof item.nilai !== 'object') {
      return {
        valid: false,
        error: `Entri "${id}" wajib memiliki objek "nilai".`,
      };
    }

    const nilai = {};
    for (const c of criteria) {
      const rawVal = Number(item.nilai[c.id]);
      if (!Number.isFinite(rawVal) || rawVal <= 0) {
        return {
          valid: false,
          error: `Nilai kriteria ${c.id} (${c.nama}) pada "${id}" harus angka positif (> 0).`,
        };
      }
      if (c.id === 'C6' && (rawVal < 1 || rawVal > 4)) {
        return {
          valid: false,
          error: `Nilai C6 pada "${id}" harus berada pada skala 1–4.`,
        };
      }
      nilai[c.id] = rawVal;
    }

    normalized.push({
      id,
      nama,
      segmen,
      spesifikasiRingkas: spesifikasiRingkas || '-',
      nilai,
    });
  }

  return { valid: true, laptops: normalized };
}
