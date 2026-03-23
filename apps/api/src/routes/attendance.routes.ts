import { Router, Request, Response, NextFunction } from 'express';
import { authenticate } from '../middleware/authenticate';
import { AuthenticatedRequest } from '../types/auth.types';
import { attendanceService } from '../services/attendance.service';

const router: Router = Router();

/**
 * GET /api/v1/attendance/history
 * Get attendance history for a date range
 * Query params: start, end (YYYY-MM-DD format)
 */
router.get(
  '/history',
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

      const { start, end } = req.query;

      if (!start || !end) {
        res.status(400).json({
          success: false,
          error: 'Start and end dates are required',
          code: 'MISSING_PARAMS',
        });
        return;
      }

      const records = await attendanceService.getAttendanceHistory(
        user.userId,
        String(start),
        String(end)
      );

      res.status(200).json({
        success: true,
        data: {
          records,
          count: records.length,
          startDate: start,
          endDate: end,
        },
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * GET /api/v1/attendance/weekly
 * Get current week's timesheet
 */
router.get(
  '/weekly',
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

      const timesheet = await attendanceService.getWeeklyTimesheet(user.userId);

      res.status(200).json({
        success: true,
        data: timesheet,
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * GET /api/v1/attendance/analytics
 * Get attendance analytics summary
 * Query params: days (default: 30)
 */
router.get(
  '/analytics',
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

      const daysParam = req.query.days;
      const days = daysParam ? parseInt(String(daysParam), 10) : 30;

      if (isNaN(days) || days < 1 || days > 90) {
        res.status(400).json({
          success: false,
          error: 'Invalid days parameter. Must be between 1 and 90',
          code: 'INVALID_PARAMS',
        });
        return;
      }

      const analytics = await attendanceService.getAttendanceAnalytics(user.userId, days);

      res.status(200).json({
        success: true,
        data: analytics,
      });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
