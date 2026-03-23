import { LoginRequest, User, LoginResponse, TokenPayload } from '../types/auth.types';
import { signAccessToken, verifyRefreshToken } from '../utils/jwt';
import prisma from '../config/database';

export class AuthError extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode: number = 401
  ) {
    super(message);
    this.name = 'AuthError';
  }
}

export class AuthService {
  async login(credentials: LoginRequest): Promise<LoginResponse> {
    const { email, password } = credentials;
    console.log(`[Auth] Login attempt for email: ${email}`);

    if (!email || !password) {
      throw new AuthError('Email and password are required', 'MISSING_CREDENTIALS', 400);
    }

    try {
      // Query users table using raw SQL
      const userQuery = `SELECT [_id], [email], [firstName], [lastName], [team] FROM [dbo].[users] WHERE [email] = '${email}'`;
      const userRecords: any[] = await prisma.$queryRawUnsafe(userQuery);

      if (!userRecords || userRecords.length === 0) {
        console.log(`[Auth] User not found: ${email}`);
        throw new AuthError('Invalid email or password', 'INVALID_CREDENTIALS', 401);
      }

      const userRecord = userRecords[0];
      console.log(`[Auth] User found: ${userRecord._id}`);

      // Get Location from 247HRM table
      // Find user details in 247HRM table using email
      console.log(`[Auth] Looking up HRM record for email: ${email}`);
      const hrmQuery = `
        SELECT [Location], [Team Name], [Team Lead Name], [Employee Code], [Designation]
        FROM [dbo].[247HRM]
        WHERE [Email Id] = '${email}'
      `;
      const hrmRecords: any[] = await prisma.$queryRawUnsafe(hrmQuery);
      const hrmRecord = hrmRecords.length > 0 ? hrmRecords[0] : null;

      if (hrmRecord) {
        console.log(
          `[Auth] HRM data found - Location: ${hrmRecord.Location}, Team: ${hrmRecord['Team Name']}`
        );
      }

      // Verify hardcoded password
      if (password !== 'Indi123$') {
        console.log(`[Auth] Invalid password for user: ${email}`);
        throw new AuthError('Invalid email or password', 'INVALID_CREDENTIALS', 401);
      }

      console.log(`[Auth] Password verified successfully`);

      // Build user object
      const fullName = `${userRecord.firstName || ''} ${userRecord.lastName || ''}`.trim();
      const user: User = {
        id: userRecord._id,
        email: userRecord.email || email,
        name: fullName || 'Unknown',
        team: hrmRecord?.['Team Name'] || userRecord.team || 'Not Assigned',
        center: hrmRecord?.Location || 'Not Assigned',
        role: 'agent', // Default role since no role column exists in database
        designation: hrmRecord?.Designation || '',
        teamLead: hrmRecord?.['Team Lead Name'] || 'Not Assigned',
      };

      const tokenPayload: Omit<TokenPayload, 'iat' | 'exp'> = {
        userId: user.id,
        email: user.email,
        role: user.role,
      };

      const accessToken = signAccessToken(tokenPayload);

      return {
        success: true,
        data: { token: accessToken, user },
        message: 'Login successful',
      };
    } catch (error) {
      if (error instanceof AuthError) {
        throw error;
      }
      console.error('[Auth] Login error:', error);
      throw new AuthError('Authentication failed', 'AUTH_FAILED', 500);
    }
  }

  async refreshToken(refreshToken: string): Promise<LoginResponse> {
    if (!refreshToken) {
      throw new AuthError('Refresh token is required', 'MISSING_TOKEN', 400);
    }

    try {
      const decoded = verifyRefreshToken(refreshToken);

      const userQuery = `SELECT [_id], [email], [firstName], [lastName], [team] FROM [dbo].[users] WHERE [_id] = '${decoded.userId}'`;
      const userRecords: any[] = await prisma.$queryRawUnsafe(userQuery);

      if (!userRecords || userRecords.length === 0) {
        throw new AuthError('User not found', 'USER_NOT_FOUND', 404);
      }

      const userRecord = userRecords[0];

      // Get Location from 247HRM
      const hrmQuery = `
        SELECT [Location], [Team Name], [Team Lead Name], [Employee Code], [Designation]
        FROM [dbo].[247HRM]
        WHERE [Email Id] = '${userRecord.email}'
      `;
      const hrmRecords: any[] = await prisma.$queryRawUnsafe(hrmQuery);
      const hrmRecord = hrmRecords.length > 0 ? hrmRecords[0] : null;

      const fullName = `${userRecord.firstName || ''} ${userRecord.lastName || ''}`.trim();
      const user: User = {
        id: userRecord._id,
        email: userRecord.email,
        name: fullName || 'Unknown',
        team: hrmRecord?.['Team Name'] || userRecord.team || 'Not Assigned',
        center: hrmRecord?.Location || 'Not Assigned',
        role: 'agent',
        designation: hrmRecord?.Designation || '',
        teamLead: hrmRecord?.['Team Lead Name'] || 'Not Assigned',
      };

      const tokenPayload: Omit<TokenPayload, 'iat' | 'exp'> = {
        userId: user.id,
        email: user.email,
        role: user.role,
      };

      const newAccessToken = signAccessToken(tokenPayload);

      return {
        success: true,
        data: { token: newAccessToken, user },
        message: 'Token refreshed successfully',
      };
    } catch (error) {
      if (error instanceof AuthError) {
        throw error;
      }
      if (error instanceof Error && error.name === 'TokenExpiredError') {
        throw new AuthError('Refresh token expired', 'TOKEN_EXPIRED', 401);
      }
      if (error instanceof Error && error.name === 'JsonWebTokenError') {
        throw new AuthError('Invalid refresh token', 'INVALID_TOKEN', 401);
      }
      console.error('Refresh token error:', error);
      throw new AuthError('Token refresh failed', 'REFRESH_FAILED', 500);
    }
  }

  async logout(): Promise<{ success: boolean; message: string }> {
    return { success: true, message: 'Logout successful' };
  }

  async getUserById(userId: string): Promise<User | null> {
    try {
      const userQuery = `SELECT [_id], [email], [firstName], [lastName], [team] FROM [dbo].[users] WHERE [_id] = '${userId}'`;
      const userRecords: any[] = await prisma.$queryRawUnsafe(userQuery);

      if (!userRecords || userRecords.length === 0) {
        return null;
      }

      const userRecord = userRecords[0];

      // Get Location from 247HRM
      // Get HRM data
      const hrmQuery = `
        SELECT [Location], [Team Name], [Team Lead Name], [Employee Code], [Designation]
        FROM [dbo].[247HRM]
        WHERE [Email Id] = '${userRecord.email}'
      `;
      const hrmRecords: any[] = await prisma.$queryRawUnsafe(hrmQuery);
      const hrmRecord = hrmRecords.length > 0 ? hrmRecords[0] : null;

      const fullName = `${userRecord.firstName || ''} ${userRecord.lastName || ''}`.trim();
      return {
        id: userRecord._id,
        email: userRecord.email,
        name: fullName || 'Unknown',
        team: hrmRecord?.['Team Name'] || userRecord.team || 'Not Assigned',
        center: hrmRecord?.Location || 'Not Assigned',
        role: 'agent',
        designation: hrmRecord?.Designation || '',
        teamLead: hrmRecord?.['Team Lead Name'] || 'Not Assigned',
      };
    } catch (error) {
      console.error('GetUserById error:', error);
      return null;
    }
  }
}

export const authService = new AuthService();
export default authService;
