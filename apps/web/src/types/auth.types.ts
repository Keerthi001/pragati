/**
 * Login request body sent to API
 */
export interface LoginRequest {
  email: string;
  password: string;
}

/**
 * User data structure returned from API
 */
export interface User {
  id: string;
  email: string;
  name: string;
  team?: string;
  center?: string;
  role: 'agent' | 'manager' | 'admin';
  designation?: string;
  joinDate?: string;
  teamLead?: string;
  employeeCode?: string;
}

/**
 * Login response from API
 */
export interface LoginResponse {
  success: boolean;
  data: {
    token: string;
    user: User;
  };
  message?: string;
}

/**
 * Error response from authentication endpoints
 */
export interface AuthErrorResponse {
  success: false;
  error: string;
  code?: string;
}

/**
 * Authentication state in frontend store
 */
export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

/**
 * JWT Token payload (decoded)
 */
export interface TokenPayload {
  userId: string;
  email: string;
  role: string;
  iat?: number;
  exp?: number;
}

/**
 * Login form validation errors
 */
export interface LoginFormErrors {
  email?: string;
  password?: string;
  general?: string;
}
