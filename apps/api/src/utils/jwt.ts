import jwt, { SignOptions, VerifyOptions, Secret } from 'jsonwebtoken';
import { TokenPayload, JwtConfig } from '../types/auth.types';

// JWT configuration from environment variables
const jwtConfig: JwtConfig = {
  secret: process.env.JWT_SECRET || 'default-secret-change-in-production',
  expiresIn: process.env.JWT_EXPIRES_IN || '8h',
  issuer: 'indivillage-api',
  audience: 'indivillage-dashboard',
};

// Refresh token configuration
const refreshConfig: JwtConfig = {
  secret: process.env.JWT_REFRESH_SECRET || 'default-refresh-secret-change-in-production',
  expiresIn: '7d',
  issuer: 'indivillage-api',
  audience: 'indivillage-dashboard',
};

/**
 * Sign a new JWT access token
 * @param payload - Token payload containing userId, email, role
 * @returns Signed JWT string
 */
export function signAccessToken(payload: Omit<TokenPayload, 'iat' | 'exp'>): string {
  const options: SignOptions = {
    expiresIn: jwtConfig.expiresIn as SignOptions['expiresIn'],
    issuer: jwtConfig.issuer,
    audience: jwtConfig.audience,
  };
  return jwt.sign(payload, jwtConfig.secret as Secret, options);
}

/**
 * Sign a new JWT refresh token
 * @param payload - Token payload containing userId
 * @returns Signed JWT string
 */
export function signRefreshToken(payload: Pick<TokenPayload, 'userId'>): string {
  const options: SignOptions = {
    expiresIn: refreshConfig.expiresIn as SignOptions['expiresIn'],
    issuer: refreshConfig.issuer,
    audience: refreshConfig.audience,
  };
  return jwt.sign(payload, refreshConfig.secret as Secret, options);
}

/**
 * Verify and decode a JWT access token
 * @param token - JWT string to verify
 * @returns Decoded TokenPayload
 * @throws Error if token is invalid or expired
 */
export function verifyAccessToken(token: string): TokenPayload {
  const options: VerifyOptions = {
    issuer: jwtConfig.issuer,
    audience: jwtConfig.audience,
  };
  return jwt.verify(token, jwtConfig.secret as Secret, options) as TokenPayload;
}

/**
 * Verify and decode a JWT refresh token
 * @param token - Refresh token string to verify
 * @returns Decoded TokenPayload
 * @throws Error if token is invalid or expired
 */
export function verifyRefreshToken(token: string): TokenPayload {
  const options: VerifyOptions = {
    issuer: refreshConfig.issuer,
    audience: refreshConfig.audience,
  };
  return jwt.verify(token, refreshConfig.secret as Secret, options) as TokenPayload;
}

/**
 * Decode a token without verifying (for debugging)
 * @param token - JWT string to decode
 * @returns Decoded payload or null
 */
export function decodeToken(token: string): TokenPayload | null {
  try {
    return jwt.decode(token) as TokenPayload;
  } catch {
    return null;
  }
}

/**
 * Check if a token is expired
 * @param token - JWT string to check
 * @returns boolean indicating if token is expired
 */
export function isTokenExpired(token: string): boolean {
  try {
    const decoded = decodeToken(token);
    if (!decoded || !decoded.exp) return true;
    return Date.now() >= decoded.exp * 1000;
  } catch {
    return true;
  }
}

/**
 * Get token expiration time in milliseconds
 * @param token - JWT string
 * @returns Expiration timestamp or null
 */
export function getTokenExpiry(token: string): number | null {
  const decoded = decodeToken(token);
  return decoded?.exp ? decoded.exp * 1000 : null;
}

/**
 * Get time until token expiration in seconds
 * @param token - JWT string
 * @returns Seconds until expiration or 0 if expired
 */
export function getTimeUntilExpiry(token: string): number {
  const expiry = getTokenExpiry(token);
  if (!expiry) return 0;
  const remaining = Math.floor((expiry - Date.now()) / 1000);
  return Math.max(0, remaining);
}
