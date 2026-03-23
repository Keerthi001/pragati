import { Router, Request, Response, NextFunction } from 'express';
import { authService, AuthError } from '../services/auth.service';
import { authenticate } from '../middleware/authenticate';
import { AuthenticatedRequest } from '../types/auth.types';

const router: Router = Router();

/**
 * POST /api/v1/auth/login
 * Authenticate user and return JWT tokens
 */
router.post('/login', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  console.log(`[Auth Route] Login request received: ${req.body.email}`);
  try {
    const { email, password } = req.body;

    console.log(`[Auth Route] Calling authService.login for: ${email}`);
    const result = await authService.login({ email, password });
    console.log(`[Auth Route] Login successful for: ${email}`);

    res.status(200).json(result);
  } catch (error) {
    console.error(`[Auth Route] Login error for ${req.body.email}:`, error);
    if (error instanceof AuthError) {
      res.status(error.statusCode).json({
        success: false,
        error: error.message,
        code: error.code,
      });
      return;
    }
    next(error);
  }
});

/**
 * POST /api/v1/auth/refresh
 * Refresh access token using refresh token
 */
router.post('/refresh', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      res.status(400).json({
        success: false,
        error: 'Refresh token is required',
        code: 'MISSING_TOKEN',
      });
      return;
    }

    const result = await authService.refreshToken(refreshToken);

    res.status(200).json(result);
  } catch (error) {
    if (error instanceof AuthError) {
      res.status(error.statusCode).json({
        success: false,
        error: error.message,
        code: error.code,
      });
      return;
    }
    next(error);
  }
});

/**
 * POST /api/v1/auth/logout
 * Logout user (stateless - client removes token)
 */
router.post('/logout', async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const result = await authService.logout();
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/v1/auth/me
 * Get current authenticated user profile
 */
router.get(
  '/me',
  authenticate,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const user = (req as AuthenticatedRequest).user;

      if (!user) {
        res.status(401).json({
          success: false,
          error: 'Authentication required',
          code: 'AUTH_REQUIRED',
        });
        return;
      }

      // Fetch full user profile from database
      const userProfile = await authService.getUserById(user.userId);

      if (!userProfile) {
        res.status(404).json({
          success: false,
          error: 'User not found',
          code: 'USER_NOT_FOUND',
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: {
          user: userProfile,
        },
      });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
