import axios, { AxiosInstance, AxiosError, InternalAxiosRequestConfig } from 'axios';

// API base URL from environment variables
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api/v1';

/**
 * Axios instance with default configuration
 */
export const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000, // 30 seconds timeout
});

/**
 * Request interceptor to attach Authorization header
 */
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    // Get token from localStorage
    const token = localStorage.getItem('accessToken');

    // Attach Authorization header if token exists
    if (token && config.headers) {
      config.headers.Authorization = 'Bearer ' + token;
    }

    return config;
  },
  (error: AxiosError) => {
    return Promise.reject(error);
  }
);

/**
 * Response interceptor to handle errors globally
 */
apiClient.interceptors.response.use(
  (response) => {
    return response;
  },
  (error: AxiosError) => {
    // Handle 401 Unauthorized - token expired or invalid
    if (error.response?.status === 401) {
      // Clear auth data
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('user');

      // Redirect to login page if not already there
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }

    return Promise.reject(error);
  }
);

/**
 * Generic GET request
 */
export const get = <T>(url: string, params?: Record<string, unknown>) => {
  return apiClient.get<T>(url, { params });
};

/**
 * Generic POST request
 */
export const post = <T>(url: string, data?: unknown) => {
  return apiClient.post<T>(url, data);
};

/**
 * Generic PUT request
 */
export const put = <T>(url: string, data?: unknown) => {
  return apiClient.put<T>(url, data);
};

/**
 * Generic DELETE request
 */
export const del = <T>(url: string) => {
  return apiClient.delete<T>(url);
};

export default apiClient;
