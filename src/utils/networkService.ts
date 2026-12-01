import { getStorageItem } from './localStorageService';

interface FetchOptions extends RequestInit {
  data?: any;
}

/**
 * Builds a readable message from a Django REST Framework error body:
 * { detail }, { error }, { message } or field errors like { name: ["This field is required."] }.
 */
const extractErrorMessage = (data: any, status: number): string => {
  if (data && typeof data === 'object') {
    if (typeof data.message === 'string') return data.message;
    if (typeof data.detail === 'string') return data.detail;
    if (typeof data.error === 'string') return data.error;
    const fieldErrors = Object.entries(data)
      .map(([field, value]) => {
        const text = Array.isArray(value) ? value.join(' ') : typeof value === 'string' ? value : '';
        if (!text) return '';
        return field === 'non_field_errors' ? text : `${field}: ${text}`;
      })
      .filter(Boolean);
    if (fieldErrors.length) return fieldErrors.join(' | ');
  }
  if (status === 401) return 'Your session has expired. Please log in again.';
  if (status === 403) return 'You do not have permission to perform this action.';
  return `Request failed (${status})`;
};

export const fetchWithAuth =async <T>(url: string, options: FetchOptions = {}): Promise<T> => {
  const token = getStorageItem<string>('auth_token');
  
  const headers = new Headers(options.headers || {});
  headers.append('Content-Type', 'application/json');
  if (token) {
    headers.append('Authorization', `Bearer ${token}`);
  }

  const config: RequestInit = {
    ...options,
    headers,
  };

  if (options.data) {
    config.body = JSON.stringify(options.data);
  }

  try {
    const response = await fetch(url, config);
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(extractErrorMessage(errorData, response.status));
    }
    
    // For 204 No Content
    if (response.status === 204) return {} as T;

    return await response.json() as T;
  } catch (error) {
    console.error('Fetch error:', error);
    throw error;
  }
};

export const networkService = {
  get: <T>(url: string, options?: FetchOptions) => fetchWithAuth<T>(url, { ...options, method: 'GET' }),
  post: <T>(url: string, data: any, options?: FetchOptions) => fetchWithAuth<T>(url, { ...options, method: 'POST', data }),
  put: <T>(url: string, data: any, options?: FetchOptions) => fetchWithAuth<T>(url, { ...options, method: 'PUT', data }),
  patch: <T>(url: string, data: any, options?: FetchOptions) => fetchWithAuth<T>(url, { ...options, method: 'PATCH', data }),
  delete: <T>(url: string, options?: FetchOptions) => fetchWithAuth<T>(url, { ...options, method: 'DELETE' }),
};
