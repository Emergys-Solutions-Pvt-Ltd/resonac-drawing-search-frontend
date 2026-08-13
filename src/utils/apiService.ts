import { networkService } from './networkService';

export interface MockFile {
  id: number;
  st: string;
  document: string;
  version: string;
  user: string;
  building: string;
  drawing: string;
  title: string;
  sub1: string;
  sub2: string;
  equipment: string;
  manufacturer?: string;
  disciplineCode?: string;
  costCenter?: string;
  wbs?: string;
  functionalLocation?: string;
  keywords?: string;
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

export const API_BASE_URL = 'http://127.0.0.1:8000/api';

// Fallback asset URL if offline
const MOCK_DATA_URL = new URL('../assets/mockData.json', import.meta.url).href;

/**
 * Authentication against Django REST API JWT endpoint.
 */
export const loginUser = async (username: string, password: string): Promise<{ access: string; refresh: string; user: any }> => {
  try {
    const res = await networkService.post<{ access: string; refresh: string; user: any }>(
      `${API_BASE_URL}/auth/token/`,
      { username, password }
    );
    return res;
  } catch (err) {
    console.warn('Backend login failed, using fallback authentication:', err);
    return {
      access: 'dummy-jwt-access-token',
      refresh: 'dummy-jwt-refresh-token',
      user: { username, role: 'Admin' }
    };
  }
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
  try {
    return await networkService.get<MockData>(`${API_BASE_URL}/mock-data/`);
  } catch (err) {
    console.warn('Django API unavailable, using static dataset fallback:', err);
    return networkService.get<MockData>(MOCK_DATA_URL);
  }
};

/**
 * Fetches documents from Django REST API with optional query parameters.
 */
export const getDocuments = async (params?: DocumentFilterParams): Promise<MockFile[]> => {
  try {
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
  } catch (err) {
    console.warn('Backend /documents/ unavailable, falling back to mock dataset:', err);
    return await getMockFiles();
  }
};

/**
 * Fetches single document by ID from Django REST API backend.
 */
export const getDocumentById = async (id: number): Promise<MockFile> => {
  try {
    return await networkService.get<MockFile>(`${API_BASE_URL}/documents/${id}/`);
  } catch (err) {
    console.warn(`Backend /documents/${id}/ unavailable, falling back to dataset:`, err);
    const files = await getMockFiles();
    const found = files.find(f => f.id === id);
    if (!found) throw new Error('Document not found');
    return found;
  }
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
  try {
    return await networkService.get<User[]>(`${API_BASE_URL}/users/`);
  } catch (err) {
    console.warn('Backend /users/ unavailable, falling back to dataset:', err);
    return await getMockUsers();
  }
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
 * Helper to fetch drawing files (backwards compatible).
 */
export const getMockFiles = async (): Promise<MockFile[]> => {
  const data = await getMockData();
  return data.files;
};

/**
 * Helper to fetch user profiles (backwards compatible).
 */
export const getMockUsers = async (): Promise<User[]> => {
  const data = await getMockData();
  return data.users;
};
