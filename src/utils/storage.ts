import { ConfiguredPackage, AppSettings, ConfigurationExport } from '../types';

const DB_NAME = 'HospitalPackageRevenueDB';
const DB_VERSION = 1;
const STORE_PACKAGES = 'packages';
const STORE_SETTINGS = 'settings';

const LOCAL_STORAGE_PACKAGES_KEY = 'hpr_saved_packages_v1';
const LOCAL_STORAGE_SETTINGS_KEY = 'hpr_app_settings_v1';
const LOCAL_STORAGE_DEPTS_KEY = 'hpr_common_departments_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  currencySymbol: '₱',
  defaultEpisodeCount: 1,
  dateFormat: 'YYYY-MM-DD',
  theme: 'light',
};

export const DEFAULT_COMMON_DEPARTMENTS = [
  'Laboratory',
  'Radiology',
  'NICIS',
  'Ultrasound',
  'X-Ray',
  'Cardiology / ECG',
  'Endoscopy',
  'Physical Therapy',
  'Nuclear Medicine',
  'Dental',
  'Ophthalmology',
  'Pulmonology',
];

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB not supported'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_PACKAGES)) {
        db.createObjectStore(STORE_PACKAGES, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_SETTINGS)) {
        db.createObjectStore(STORE_SETTINGS, { keyPath: 'key' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function getSavedPackages(): Promise<ConfiguredPackage[]> {
  try {
    const db = await openDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_PACKAGES, 'readonly');
      const store = tx.objectStore(STORE_PACKAGES);
      const request = store.getAll();

      request.onsuccess = () => {
        const results = request.result as ConfiguredPackage[];
        if (results && results.length > 0) {
          resolve(results.filter(p => p && p.name));
        } else {
          // Check localStorage fallback
          const local = localStorage.getItem(LOCAL_STORAGE_PACKAGES_KEY);
          if (local) {
            try {
              const parsed = JSON.parse(local);
              resolve(Array.isArray(parsed) ? parsed.filter(p => p && p.name) : []);
            } catch {
              resolve([]);
            }
          } else {
            resolve([]);
          }
        }
      };
      request.onerror = () => {
        const local = localStorage.getItem(LOCAL_STORAGE_PACKAGES_KEY);
        try {
          const parsed = local ? JSON.parse(local) : [];
          resolve(Array.isArray(parsed) ? parsed.filter(p => p && p.name) : []);
        } catch {
          resolve([]);
        }
      };
    });
  } catch (err) {
    console.warn('Falling back to localStorage for packages:', err);
    try {
      const local = localStorage.getItem(LOCAL_STORAGE_PACKAGES_KEY);
      if (local) {
        const parsed = JSON.parse(local);
        return Array.isArray(parsed) ? parsed.filter(p => p && p.name) : [];
      }
    } catch {
      return [];
    }
    return [];
  }
}

export async function savePackages(packages: ConfiguredPackage[]): Promise<void> {
  try {
    localStorage.setItem(LOCAL_STORAGE_PACKAGES_KEY, JSON.stringify(packages));
  } catch (e) {
    console.error('Failed to write to localStorage', e);
  }

  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_PACKAGES, 'readwrite');
      const store = tx.objectStore(STORE_PACKAGES);
      store.clear();
      for (const pkg of packages) {
        store.put(pkg);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.warn('IndexedDB save failed, saved to localStorage only:', err);
  }
}

export async function getAppSettings(): Promise<AppSettings> {
  try {
    const local = localStorage.getItem(LOCAL_STORAGE_SETTINGS_KEY);
    if (local) {
      return { ...DEFAULT_SETTINGS, ...JSON.parse(local) };
    }
  } catch {
    // fallback
  }
  return DEFAULT_SETTINGS;
}

export async function saveAppSettings(settings: AppSettings): Promise<void> {
  try {
    localStorage.setItem(LOCAL_STORAGE_SETTINGS_KEY, JSON.stringify(settings));
  } catch (e) {
    console.error('Failed to save settings to localStorage', e);
  }
}

export function getCommonDepartments(): string[] {
  try {
    const local = localStorage.getItem(LOCAL_STORAGE_DEPTS_KEY);
    if (local) {
      return JSON.parse(local);
    }
  } catch {
    // fallback
  }
  return DEFAULT_COMMON_DEPARTMENTS;
}

export function saveCommonDepartments(depts: string[]): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_DEPTS_KEY, JSON.stringify(depts));
  } catch (e) {
    console.error('Failed to save common departments', e);
  }
}

export function exportConfigAsJson(packages: ConfiguredPackage[], settings: AppSettings): string {
  const exportData: ConfigurationExport = {
    version: '1.0.0',
    appName: 'Package Revenue and Episode Reporting System',
    exportedAt: new Date().toISOString(),
    packages,
    settings,
    commonDepartments: getCommonDepartments(),
  };
  return JSON.stringify(exportData, null, 2);
}

export interface ImportResult {
  success: boolean;
  importedCount: number;
  message: string;
  packages: ConfiguredPackage[];
  settings?: AppSettings;
  commonDepartments?: string[];
  conflicts: {
    existingPkg: ConfiguredPackage;
    newPkg: ConfiguredPackage;
  }[];
  errors?: string[];
  warnings?: string[];
}

export function validateAndParseImportJson(
  jsonString: string,
  existingPackages: ConfiguredPackage[]
): ImportResult {
  try {
    const data = JSON.parse(jsonString);
    if (!data || typeof data !== 'object') {
      return {
        success: false,
        importedCount: 0,
        message: 'Invalid JSON file: Root object missing.',
        packages: [],
        conflicts: [],
      };
    }

    const importedPackages: ConfiguredPackage[] = Array.isArray(data.packages)
      ? data.packages
      : Array.isArray(data)
      ? data
      : [];

    if (importedPackages.length === 0) {
      return {
        success: false,
        importedCount: 0,
        message: 'No package configurations found in this file.',
        packages: [],
        conflicts: [],
      };
    }

    // Validate package structure
    const validPackages: ConfiguredPackage[] = [];
    const conflicts: { existingPkg: ConfiguredPackage; newPkg: ConfiguredPackage }[] = [];

    const existingMapByName = new Map(
      existingPackages.filter(p => p && p.name).map((p) => [p.name.trim().toLowerCase(), p])
    );
    const existingMapById = new Map(existingPackages.filter(p => p && p.id).map((p) => [p.id, p]));

    for (const rawPkg of importedPackages) {
      if (!rawPkg.name || typeof rawPkg.name !== 'string') continue;

      const cleanPkg: ConfiguredPackage = {
        id: rawPkg.id || `pkg_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        name: rawPkg.name.trim(),
        alias: rawPkg.alias?.trim() || rawPkg.name.trim(),
        mappedHeaders: Array.isArray(rawPkg.mappedHeaders) ? rawPkg.mappedHeaders : [rawPkg.name],
        departmentMappings: Array.isArray(rawPkg.departmentMappings) ? rawPkg.departmentMappings : [],
        episodeMultiplier: rawPkg.episodeMultiplier || {},
        departmentRevenueConfig: rawPkg.departmentRevenueConfig || {},
        description: rawPkg.description || '',
        color: rawPkg.color || undefined,
        createdAt: rawPkg.createdAt || Date.now(),
        updatedAt: rawPkg.updatedAt || Date.now(),
      };

      const match =
        existingMapById.get(cleanPkg.id) ||
        existingMapByName.get(cleanPkg.name.toLowerCase());

      if (match) {
        conflicts.push({ existingPkg: match, newPkg: cleanPkg });
      }

      validPackages.push(cleanPkg);
    }

    return {
      success: true,
      importedCount: validPackages.length,
      message: `Successfully validated ${validPackages.length} package configuration(s).`,
      packages: validPackages,
      settings: data.settings,
      commonDepartments: data.commonDepartments,
      conflicts,
    };
  } catch (err: any) {
    return {
      success: false,
      importedCount: 0,
      message: `Failed to parse JSON: ${err?.message || 'Invalid syntax'}`,
      packages: [],
      conflicts: [],
    };
  }
}
