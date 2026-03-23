import { Router, Request, Response, NextFunction } from 'express';
import { authenticate } from '../middleware/authenticate';
import { AuthenticatedRequest } from '../types/auth.types';
import prisma from '../config/database';

const router: Router = Router();

// Helper to format date as YYYY-MM-DD
const formatDate = (date: Date): string => {
  return date.toISOString().split('T')[0];
};

// GET /api/v1/performance/today
router.get(
  '/today',
  authenticate,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const user = (req as AuthenticatedRequest).user;
      if (!user) {
        res.status(401).json({ success: false, error: 'Authentication required' });
        return;
      }

      const today = new Date();
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);

      const todayStr = formatDate(today);
      const yesterdayStr = formatDate(yesterday);

      console.log(
        `[Performance/today] User: ${user.userId}, Today: ${todayStr}, Yesterday: ${yesterdayStr}`
      );

      // Get all analysis data for this user and filter in code
      let todayAnalysis: any[] = [];
      let yesterdayAnalysis: any[] = [];

      try {
        const allAnalysis: any = await prisma.$queryRaw`
          SELECT [Date], [count_of_tasks_completed], [Number_of_hours_Worked], [count_of_qctasks_completed]
          FROM [dbo].[userLevelAnalysis]
          WHERE [Users] = ${user.userId}
        `;

        console.log(
          `[Performance/today] Found ${Array.isArray(allAnalysis) ? allAnalysis.length : 0} total analysis records`
        );

        // Log first few records to see date format
        if (Array.isArray(allAnalysis) && allAnalysis.length > 0) {
          console.log('[Performance/today] Sample analysis records:');
          allAnalysis.slice(0, 3).forEach((item: any, i: number) => {
            const rawDate = item.Date;
            const parsedDate = rawDate ? new Date(rawDate) : null;
            const dateStr = parsedDate ? parsedDate.toISOString().split('T')[0] : 'invalid';
            console.log(
              `  Record ${i}: Raw Date=${rawDate}, Parsed=${dateStr}, Tasks=${item.count_of_tasks_completed}`
            );
          });
        }

        // Sort by date descending to find most recent
        let mostRecentAnalysis: any[] = [];
        if (Array.isArray(allAnalysis) && allAnalysis.length > 0) {
          mostRecentAnalysis = [...allAnalysis].sort((a: any, b: any) => {
            const dateA = a.Date ? new Date(a.Date).getTime() : 0;
            const dateB = b.Date ? new Date(b.Date).getTime() : 0;
            return dateB - dateA; // Descending
          });
        }

        if (Array.isArray(allAnalysis)) {
          allAnalysis.forEach((item: any) => {
            const itemDate = item.Date ? new Date(item.Date).toISOString().split('T')[0] : '';
            if (itemDate === todayStr) {
              todayAnalysis.push(item);
            } else if (itemDate === yesterdayStr) {
              yesterdayAnalysis.push(item);
            }
          });
        }

        // If no data for today, use most recent data
        if (todayAnalysis.length === 0 && mostRecentAnalysis.length > 0) {
          const mostRecentDate = mostRecentAnalysis[0].Date
            ? new Date(mostRecentAnalysis[0].Date).toISOString().split('T')[0]
            : '';
          console.log(
            `[Performance/today] No data for today, using most recent from ${mostRecentDate}`
          );
          todayAnalysis = mostRecentAnalysis.filter((item: any) => {
            const itemDate = item.Date ? new Date(item.Date).toISOString().split('T')[0] : '';
            return itemDate === mostRecentDate;
          });
        }

        console.log(
          `[Performance/today] Today: ${todayAnalysis.length}, Yesterday: ${yesterdayAnalysis.length}`
        );
      } catch (e) {
        console.error('[Performance/today] Error fetching analysis:', e);
      }

      // Get all attendance data for this user and filter in code
      let todayAttendance: any[] = [];

      try {
        const allAttendance: any = await prisma.$queryRaw`
          SELECT [Date], [Billable Hours], [Non-Billable Hours], [Total Hours]
          FROM [dbo].[ATT_data]
          WHERE [users] = ${user.userId}
        `;

        console.log(
          `[Performance/today] Found ${Array.isArray(allAttendance) ? allAttendance.length : 0} total attendance records`
        );

        // Log first few records to see date format
        if (Array.isArray(allAttendance) && allAttendance.length > 0) {
          console.log('[Performance/today] Sample attendance records:');
          allAttendance.slice(0, 3).forEach((item: any, i: number) => {
            const rawDate = item.Date;
            const parsedDate = rawDate ? new Date(rawDate) : null;
            const dateStr = parsedDate ? parsedDate.toISOString().split('T')[0] : 'invalid';
            console.log(
              `  Record ${i}: Raw Date=${rawDate}, Parsed=${dateStr}, Total Hours=${item['Total Hours']}`
            );
          });
        }

        // Sort by date descending to find most recent
        let mostRecentAttendance: any[] = [];
        if (Array.isArray(allAttendance) && allAttendance.length > 0) {
          mostRecentAttendance = [...allAttendance].sort((a: any, b: any) => {
            const dateA = a.Date ? new Date(a.Date).getTime() : 0;
            const dateB = b.Date ? new Date(b.Date).getTime() : 0;
            return dateB - dateA; // Descending
          });
        }

        if (Array.isArray(allAttendance)) {
          todayAttendance = allAttendance.filter((item: any) => {
            const itemDate = item.Date ? new Date(item.Date).toISOString().split('T')[0] : '';
            return itemDate === todayStr;
          });
        }

        // If no data for today, use most recent data
        if (todayAttendance.length === 0 && mostRecentAttendance.length > 0) {
          const mostRecentDate = mostRecentAttendance[0].Date
            ? new Date(mostRecentAttendance[0].Date).toISOString().split('T')[0]
            : '';
          console.log(
            `[Performance/today] No attendance for today, using most recent from ${mostRecentDate}`
          );
          todayAttendance = mostRecentAttendance.filter((item: any) => {
            const itemDate = item.Date ? new Date(item.Date).toISOString().split('T')[0] : '';
            return itemDate === mostRecentDate;
          });
        }

        console.log(`[Performance/today] Today attendance: ${todayAttendance.length}`);
      } catch (e) {
        console.error('[Performance/today] Error fetching attendance:', e);
      }

      // Calculate metrics
      const tasksCompleted = todayAnalysis.reduce(
        (sum: number, item: any) => sum + (Number(item.count_of_tasks_completed) || 0),
        0
      );
      const hoursWorked = todayAnalysis.reduce(
        (sum: number, item: any) => sum + (Number(item.Number_of_hours_Worked) || 0),
        0
      );
      const qcTasksCompleted = todayAnalysis.reduce(
        (sum: number, item: any) => sum + (Number(item.count_of_qctasks_completed) || 0),
        0
      );

      const billableHours = todayAttendance.reduce(
        (sum: number, item: any) => sum + (Number(item['Billable Hours']) || 0),
        0
      );
      const nonBillableHours = todayAttendance.reduce(
        (sum: number, item: any) => sum + (Number(item['Non-Billable Hours']) || 0),
        0
      );

      const prevTasks = yesterdayAnalysis.reduce(
        (sum: number, item: any) => sum + (Number(item.count_of_tasks_completed) || 0),
        0
      );
      const prevHours = yesterdayAnalysis.reduce(
        (sum: number, item: any) => sum + (Number(item.Number_of_hours_Worked) || 0),
        0
      );

      console.log(
        `[Performance/today] Calculated - Tasks: ${tasksCompleted}, Hours: ${hoursWorked}, Billable: ${billableHours}`
      );

      const tasksDiff = tasksCompleted - prevTasks;
      const hoursDiff = hoursWorked - prevHours;

      const summary = {
        tasksCompleted: Math.round(tasksCompleted),
        hoursWorked: Math.round(hoursWorked * 100) / 100,
        qcTasksCompleted: Math.round(qcTasksCompleted),
        errorRate: 0,
        billableHours: Math.round(billableHours * 100) / 100,
        nonBillableHours: Math.round(nonBillableHours * 100) / 100,
        productivePercentage:
          hoursWorked > 0 ? Math.round((billableHours / hoursWorked) * 10000) / 100 : 0,
      };

      const trends = {
        tasksDiff: Math.round(tasksDiff),
        tasksPercentage: prevTasks > 0 ? Math.round((tasksDiff / prevTasks) * 10000) / 100 : 0,
        hoursDiff: Math.round(hoursDiff * 100) / 100,
        hoursPercentage: prevHours > 0 ? Math.round((hoursDiff / prevHours) * 10000) / 100 : 0,
        errorRateDiff: 0,
      };

      res.status(200).json({
        success: true,
        data: {
          summary,
          trends,
          comparisonDate: yesterdayStr,
        },
      });
    } catch (error) {
      console.error('[Performance/today] Unexpected error:', error);
      next(error);
    }
  }
);

// GET /api/v1/performance/trends
router.get(
  '/trends',
  authenticate,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const user = (req as AuthenticatedRequest).user;
      if (!user) {
        res.status(401).json({ success: false, error: 'Authentication required' });
        return;
      }

      const days = parseInt(req.query.days as string) || 30;
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(endDate.getDate() - days);

      const startStr = formatDate(startDate);
      const endStr = formatDate(endDate);

      console.log(`[Performance/trends] User: ${user.userId}, Range: ${startStr} to ${endStr}`);

      // Get analysis data
      let analysisData: any[] = [];
      try {
        const allAnalysis: any = await prisma.$queryRaw`
          SELECT [Date], [count_of_tasks_completed], [Number_of_hours_Worked], [count_of_qctasks_completed]
          FROM [dbo].[userLevelAnalysis]
          WHERE [Users] = ${user.userId}
        `;

        if (Array.isArray(allAnalysis)) {
          analysisData = allAnalysis.filter((item: any) => {
            const itemDate = item.Date ? new Date(item.Date).toISOString().split('T')[0] : '';
            return itemDate >= startStr && itemDate <= endStr;
          });
        }

        console.log(`[Performance/trends] Found ${analysisData.length} analysis records in range`);
      } catch (e) {
        console.error('[Performance/trends] Error fetching analysis:', e);
      }

      // Get attendance data
      let attendanceData: any[] = [];
      try {
        const allAttendance: any = await prisma.$queryRaw`
          SELECT [Date], [Billable Hours], [Non-Billable Hours], [Total Hours]
          FROM [dbo].[ATT_data]
          WHERE [users] = ${user.userId}
        `;

        if (Array.isArray(allAttendance)) {
          attendanceData = allAttendance.filter((item: any) => {
            const itemDate = item.Date ? new Date(item.Date).toISOString().split('T')[0] : '';
            return itemDate >= startStr && itemDate <= endStr;
          });
        }

        console.log(
          `[Performance/trends] Found ${attendanceData.length} attendance records in range`
        );
      } catch (e) {
        console.error('[Performance/trends] Error fetching attendance:', e);
      }

      // Group by date
      const dataMap = new Map();

      // Initialize all dates
      for (let i = 0; i < days; i++) {
        const d = new Date(startDate);
        d.setDate(d.getDate() + i);
        const dateKey = formatDate(d);
        dataMap.set(dateKey, {
          date: dateKey,
          tasksCompleted: 0,
          hoursWorked: 0,
          qcTasksCompleted: 0,
          errorRate: 0,
          billableHours: 0,
          nonBillableHours: 0,
        });
      }

      // Add analysis data
      if (Array.isArray(analysisData)) {
        analysisData.forEach((item: any) => {
          const dateKey = item.Date ? formatDate(new Date(item.Date)) : '';
          if (dateKey && dataMap.has(dateKey)) {
            const existing = dataMap.get(dateKey);
            existing.tasksCompleted += Number(item.count_of_tasks_completed) || 0;
            existing.hoursWorked += Number(item.Number_of_hours_Worked) || 0;
            existing.qcTasksCompleted += Number(item.count_of_qctasks_completed) || 0;
          }
        });
      }

      // Add attendance data
      if (Array.isArray(attendanceData)) {
        attendanceData.forEach((item: any) => {
          const dateKey = item.Date ? formatDate(new Date(item.Date)) : '';
          if (dateKey && dataMap.has(dateKey)) {
            const existing = dataMap.get(dateKey);
            existing.billableHours += Number(item['Billable Hours']) || 0;
            existing.nonBillableHours += Number(item['Non-Billable Hours']) || 0;
          }
        });
      }

      const trends = Array.from(dataMap.values()).sort(
        (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
      );

      res.status(200).json({
        success: true,
        data: {
          trends,
          days,
          count: trends.length,
        },
      });
    } catch (error) {
      console.error('[Performance/trends] Unexpected error:', error);
      next(error);
    }
  }
);

// GET /api/v1/performance/projects
router.get(
  '/projects',
  authenticate,
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const user = (req as AuthenticatedRequest).user;
      if (!user) {
        res.status(401).json({ success: false, error: 'Authentication required' });
        return;
      }

      const days = parseInt(req.query.days as string) || 30;
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(endDate.getDate() - days);

      const startStr = formatDate(startDate);
      const endStr = formatDate(endDate);

      console.log(`[Performance/projects] User: ${user.userId}, Range: ${startStr} to ${endStr}`);

      // Get project breakdown from userLevelAnalysis
      let analysisData: any[] = [];
      try {
        const allAnalysis: any = await prisma.$queryRaw`
          SELECT [table], [count_of_tasks_completed], [Number_of_hours_Worked], [count_of_qctasks_completed], [Date]
          FROM [dbo].[userLevelAnalysis]
          WHERE [Users] = ${user.userId}
        `;

        if (Array.isArray(allAnalysis)) {
          analysisData = allAnalysis.filter((item: any) => {
            const itemDate = item.Date ? new Date(item.Date).toISOString().split('T')[0] : '';
            return itemDate >= startStr && itemDate <= endStr;
          });
        }

        console.log(`[Performance/projects] Found ${analysisData.length} records in range`);
      } catch (e) {
        console.error('[Performance/projects] Error fetching project data:', e);
      }

      // Group by project (using table as project identifier)
      const projectMap = new Map();

      if (Array.isArray(analysisData)) {
        analysisData.forEach((item: any) => {
          const projectName = item.table || 'Unassigned';

          if (!projectMap.has(projectName)) {
            projectMap.set(projectName, {
              projectId: projectName.toLowerCase().replace(/\s+/g, '_'),
              projectName: projectName,
              tasksCompleted: 0,
              hoursWorked: 0,
              errorRate: 0,
              qcTasksCompleted: 0,
            });
          }

          const project = projectMap.get(projectName);
          project.tasksCompleted += Number(item.count_of_tasks_completed) || 0;
          project.hoursWorked += Number(item.Number_of_hours_Worked) || 0;
          project.qcTasksCompleted += Number(item.count_of_qctasks_completed) || 0;
        });
      }

      const projects = Array.from(projectMap.values()).sort(
        (a, b) => b.tasksCompleted - a.tasksCompleted
      );

      console.log(`[Performance/projects] Returning ${projects.length} projects`);

      res.status(200).json({
        success: true,
        data: {
          projects,
          days,
          count: projects.length,
        },
      });
    } catch (error) {
      console.error('[Performance/projects] Unexpected error:', error);
      next(error);
    }
  }
);

export default router;
