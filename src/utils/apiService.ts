import { networkService } from './networkService';

export interface MockFile {
  id: number;
  st: string;
  document: string;
  version: string;
  user: string;
  building?: string;
  drawing: string;
  title: string;
  sub1: string;
  sub2: string;
  equipment?: string;
  manufacturer?: string;
  disciplineCode?: string;
  costCenter?: string;
  wbs?: string;
  functionalLocation?: string;
  keywords?: string;
  annotations_kv?: Record<string, string>;
  tags?: string[];
  status: string;
  lastModified: string;
  fileName: string;
  fileUrl?: string | null;
}

export interface DocumentFilterParams {
  search?: string;
  manufacturer?: string;
  author?: string;
  drawingNumber?: string;
  disciplineCode?: string;
  sub1?: string;
  sub2?: string;
  costCenter?: string;
  wbs?: string;
  buildingNumber?: string;
  title?: string;
  functionalLocation?: string;
  equipmentNumber?: string;
  building?: string;
  tag?: string;
  status?: string;
  format?: string;
}

export interface User {
  id: string;
  username?: string;
  name: string;
  email: string;
  role: 'Admin' | 'Engineer' | 'Viewer';
  status: 'Active' | 'Inactive';
  lastActive: string;
  avatarColor: string;
}

export interface Permission {
  id?: number;
  key: string;
  name: string;
  description: string;
}

export interface RolePermissionItem {
  role: 'Admin' | 'Engineer' | 'Viewer' | string;
  description: string;
  permissions: string[];
}

export interface MockData {
  files: MockFile[];
  users: User[];
  permissions: Permission[];
  rolePermissions: Record<'Admin' | 'Engineer' | 'Viewer' | string, string[]>;
  roleDescriptions: Record<'Admin' | 'Engineer' | 'Viewer' | string, string>;
}

// Configured in .env (VITE_API_BASE_URL); falls back to the local Django dev server.
export const API_BASE_URL: string = (import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api').replace(/\/+$/, '');

/**
 * Authentication against Django REST API JWT endpoint.
 */
export const loginUser = async (username: string, password: string): Promise<{ access: string; refresh: string; user: any }> => {
  return await networkService.post<{ access: string; refresh: string; user: any }>(
    `${API_BASE_URL}/auth/token/`,
    { username, password }
  );
};

/**
 * Gets currently logged in user profile from REST API.
 */
export const getCurrentUser = async (): Promise<User> => {
  return await networkService.get<User>(`${API_BASE_URL}/auth/me/`);
};

/**
 * Fetches the complete dataset bundle from Django REST API backend.
 */
export const getMockData = async (): Promise<MockData> => {
  return await networkService.get<MockData>(`${API_BASE_URL}/mock-data/`);
};

/**
 * Fetches documents from Django REST API with optional query parameters.
 */
export const getDocuments = async (params?: DocumentFilterParams): Promise<MockFile[]> => {
  const queryParts: string[] = [];
  if (params) {
    Object.entries(params).forEach(([key, val]) => {
      if (val && val !== 'All') {
        queryParts.push(`${encodeURIComponent(key)}=${encodeURIComponent(val)}`);
      }
    });
  }

  const queryString = queryParts.length > 0 ? `?${queryParts.join('&')}` : '';
  return await networkService.get<MockFile[]>(`${API_BASE_URL}/documents/${queryString}`);
};

/**
 * Fetches single document by ID from Django REST API backend.
 */
export const getDocumentById = async (id: number): Promise<MockFile> => {
  return await networkService.get<MockFile>(`${API_BASE_URL}/documents/${id}/`);
};

/**
 * Creates a new document via Django REST API backend.
 */
export const createDocument = async (docData: Partial<MockFile>): Promise<MockFile> => {
  return await networkService.post<MockFile>(`${API_BASE_URL}/documents/`, docData);
};

/**
 * Updates a document via Django REST API backend.
 */
export const updateDocument = async (id: number, docData: Partial<MockFile>): Promise<MockFile> => {
  return await networkService.put<MockFile>(`${API_BASE_URL}/documents/${id}/`, docData);
};

/**
 * Deletes a document via Django REST API backend.
 */
export const deleteDocument = async (id: number): Promise<void> => {
  await networkService.delete(`${API_BASE_URL}/documents/${id}/`);
};

/**
 * Fetches users list from Django REST API backend.
 */
export const getUsers = async (): Promise<User[]> => {
  return await networkService.get<User[]>(`${API_BASE_URL}/users/`);
};

/**
 * Creates a user via Django REST API backend.
 */
export const createUser = async (userData: Partial<User> & { password?: string }): Promise<User> => {
  return await networkService.post<User>(`${API_BASE_URL}/users/`, userData);
};

/**
 * Updates a user via Django REST API backend.
 */
export const updateUser = async (id: string | number, userData: Partial<User>): Promise<User> => {
  return await networkService.put<User>(`${API_BASE_URL}/users/${id}/`, userData);
};

/**
 * Deletes a user via Django REST API backend.
 */
export const deleteUser = async (id: string | number): Promise<void> => {
  await networkService.delete(`${API_BASE_URL}/users/${id}/`);
};

/**
 * Fetches permissions list from Django REST API backend.
 */
export const getPermissions = async (): Promise<Permission[]> => {
  return await networkService.get<Permission[]>(`${API_BASE_URL}/permissions/`);
};

/**
 * Fetches roles from Django REST API backend.
 */
export const getRoles = async (): Promise<RolePermissionItem[]> => {
  return await networkService.get<RolePermissionItem[]>(`${API_BASE_URL}/roles/`);
};

/**
 * Updates permissions assigned to a role via Django REST API backend.
 */
export const updateRolePermissions = async (role: string, permissions: string[]): Promise<RolePermissionItem> => {
  return await networkService.post<RolePermissionItem>(`${API_BASE_URL}/roles/${role}/set_permissions/`, { permissions });
};

/**
 * Helper to fetch drawing files directly from API backend.
 */
export const getMockFiles = async (): Promise<MockFile[]> => {
  return await getDocuments();
};

/**
 * Helper to fetch user profiles directly from API backend.
 */
export const getMockUsers = async (): Promise<User[]> => {
  return await getUsers();
};

/* ------------------------------------------------------------------------ */
/* Settings > Shared Folders (repository sources)                           */
/* ------------------------------------------------------------------------ */

export type RepositorySourceType = 'local' | 'onedrive' | 'gdrive';

export interface RepositorySource {
  id: number;
  name: string;
  source_type: RepositorySourceType;
  sourceTypeLabel?: string;
  location: string;
  config: Record<string, string>;
  recursive: boolean;
  allowed_extensions: string;
  is_active: boolean;
  is_upload_target: boolean;
  upload_subfolder: string;
  last_scan_at: string | null;
  last_scan_status: string;
  last_scan_message: string;
  created_at?: string;
  fileCount?: number;
}

export type RepositorySourceInput = Omit<
  RepositorySource,
  'id' | 'sourceTypeLabel' | 'last_scan_at' | 'last_scan_status' | 'last_scan_message' | 'created_at' | 'fileCount'
>;

export interface ConnectionTestResult {
  ok: boolean;
  error?: string;
  sample_files?: { name: string; path: string; size: number }[];
}

export interface ScanSummary {
  scans: { source: string; found: number; created: number; updated: number; missing: number; restored: number; error: string }[];
  mapping?: { files_processed: number; by_status: Record<string, number>; sap_records: number; sap_without_file: number };
  documents?: { documents_created: number; documents_updated: number };
}

export const getRepositorySources = async (): Promise<RepositorySource[]> => {
  return await networkService.get<RepositorySource[]>(`${API_BASE_URL}/sources/`);
};

export const createRepositorySource = async (data: RepositorySourceInput): Promise<RepositorySource> => {
  return await networkService.post<RepositorySource>(`${API_BASE_URL}/sources/`, data);
};

export const updateRepositorySource = async (id: number, data: Partial<RepositorySourceInput>): Promise<RepositorySource> => {
  return await networkService.patch<RepositorySource>(`${API_BASE_URL}/sources/${id}/`, data);
};

export const deleteRepositorySource = async (id: number): Promise<void> => {
  await networkService.delete(`${API_BASE_URL}/sources/${id}/`);
};

/** Checks the folder can be reached; failures come back as { ok: false, error }. */
export const testRepositorySource = async (id: number): Promise<ConnectionTestResult> => {
  try {
    return await networkService.post<ConnectionTestResult>(`${API_BASE_URL}/sources/${id}/test-connection/`, {});
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
};

/** Scans the folder, maps files to SAP metadata and refreshes search records. */
export const scanRepositorySource = async (id: number): Promise<ScanSummary> => {
  return await networkService.post<ScanSummary>(`${API_BASE_URL}/sources/${id}/scan/`, {});
};
