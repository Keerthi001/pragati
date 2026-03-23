import { Request } from 'express';

/**
 * Login request body from client
 */
export interface LoginRequest {
  email: string;
  password: string;
}

/**
 * User data structure matching database schema
 * Combines fields from users and 247HRM tables
 */
export interface User {
  id: string;
  email: string;
  name: string;
  team?: string;
  center?: string;
  role: 'agent' | 'manager' | 'admin';
  designation?: string;
  teamLead?: string;
  tattvaId?: string;
  joinDate?: Date;
}

/**
 * JWT Token payload structure
 */
export interface TokenPayload {
  userId: string;
  email: string;
  role: string;
  iat?: number;
  exp?: number;
}

/**
 * Login response sent to client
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
 * Error response for authentication failures
 */
export interface AuthErrorResponse {
  success: false;
  error: string;
  code?: string;
}

/**
 * Authenticated Express Request
 * Extends Request with user property after JWT verification
 */
export interface AuthenticatedRequest extends Request {
  user?: TokenPayload;
}

/**
 * JWT Configuration options
 */
export interface JwtConfig {
  secret: string;
  expiresIn: string;
  issuer?: string;
  audience?: string;
}

/**
 * Password validation rules
 */
export interface PasswordRules {
  minLength: number;
  requireUppercase: boolean;
  requireLowercase: boolean;
  requireNumbers: boolean;
  requireSpecialChars: boolean;
}

/**
 * Session data structure (for future session management)
 */
export interface SessionData {
  userId: string;
  token: string;
  createdAt: Date;
  expiresAt: Date;
  lastActivity: Date;
}
