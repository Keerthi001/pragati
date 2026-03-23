import { apiClient } from '../lib/api';
import type { LoginRequest, LoginResponse, User } from '../types/auth.types';

export interface AuthApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export interface AuthErrorResponse {
  success: false;
  error: string;
  code?: string;
}

/**
 * Login user with email and password
 * @param credentials - Login credentials
 * @returns Promise with login response
 */
export const loginApi = async (credentials: LoginRequest): Promise<LoginResponse> => {
  const response = await apiClient.post<AuthApiResponse<{ token: string; user: User }>>(
    '/auth/login',
    credentials
  );
  return {
    success: response.data.success,
    data: response.data.data,
    message: response.data.message,
  };
};

/**
 * Refresh access token
 * @param refreshToken - Refresh token
 * @returns Promise with new tokens
 */
export const refreshTokenApi = async (refreshToken: string): Promise<LoginResponse> => {
  const response = await apiClient.post<AuthApiResponse<{ token: string; user: User }>>(
    '/auth/refresh',
    { refreshToken }
  );
  return {
    success: response.data.success,
    data: response.data.data,
    message: response.data.message,
  };
};

/**
 * Logout user
 * @returns Promise with logout response
 */
export const logoutApi = async (): Promise<{ success: boolean; message: string }> => {
  const response = await apiClient.post<AuthApiResponse<null>>('/auth/logout');
  return {
    success: response.data.success,
    message: response.data.message || 'Logout successful',
  };
};

/**
 * Get current authenticated user
 * @returns Promise with user data
 */
export const getCurrentUserApi = async (): Promise<{ success: boolean; data: { user: User } }> => {
  const response = await apiClient.get<AuthApiResponse<{ user: User }>>('/auth/me');
  return {
    success: response.data.success,
    data: response.data.data,
  };
};
