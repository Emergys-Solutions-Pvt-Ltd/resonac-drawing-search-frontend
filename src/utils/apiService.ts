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
  status: string;
  lastModified: string;
  fileName: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'Admin' | 'Engineer' | 'Viewer';
  status: 'Active' | 'Inactive';
  lastActive: string;
  avatarColor: string;
}

export interface Permission {
  key: string;
  name: string;
  description: string;
}

export interface MockData {
  files: MockFile[];
  users: User[];
  permissions: Permission[];
  rolePermissions: Record<'Admin' | 'Engineer' | 'Viewer', string[]>;
  roleDescriptions: Record<'Admin' | 'Engineer' | 'Viewer', string>;
}

// Vite resolved asset URL for the mock data JSON file
const MOCK_DATA_URL = new URL('../assets/mockData.json', import.meta.url).href;

/**
 * Fetches the complete mock dataset from the JSON file via the network service.
 */
export const getMockData = async (): Promise<MockData> => {
  return networkService.get<MockData>(MOCK_DATA_URL);
};

/**
 * Fetches only the engineering drawing files list from the mock dataset.
 */
export const getMockFiles = async (): Promise<MockFile[]> => {
  const data = await getMockData();
  return data.files;
};

/**
 * Fetches only the user profiles list from the mock dataset.
 */
export const getMockUsers = async (): Promise<User[]> => {
  const data = await getMockData();
  return data.users;
};
