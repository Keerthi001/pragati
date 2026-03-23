import prisma from '../config/database';
import { ValidationError } from '../utils/AppError';

/**
 * Attendance record for a single day
 */
export interface AttendanceRecord {
  date: string;
  status: 'present' | 'absent' | 'leave' | 'half-day' | 'weekend' | 'holiday';
  loginTime?: string;
  logoutTime?: string;
  workHours: number;
  breakHours: number;
  billableHours: number;
  nonBillableHours: number;
  tasksCompleted?: number;
  errorRate?: number;
  notes?: string;
}

/**
 * Weekly timesheet data
 */
export interface WeeklyTimesheet {
  weekStart: string;
  weekEnd: string;
  days: AttendanceRecord[];
  summary: {
    totalDays: number;
    presentDays: number;
    absentDays: number;
    leaveDays: number;
    totalWorkHours: number;
    totalBillableHours: number;
    totalNonBillableHours: number;
    averageHoursPerDay: number;
  };
}

/**
 * Attendance analytics summary
 */
export interface AttendanceAnalytics {
  period: {
    startDate: string;
    endDate: string;
    totalDays: number;
    workingDays: number;
  };
  attendance: {
    daysWorked: number;
    daysAbsent: number;
    daysOnLeave: number;
    attendanceRate: number;
  };
  hours: {
    averageHoursPerDay: number;
    totalHoursWorked: number;
    totalBillableHours: number;
    totalNonBillableHours: number;
    billableRatio: number;
  };
  consistency: {
    targetHoursMet: number;
    consistencyScore: number;
    averageLoginTime?: string;
    averageLogoutTime?: string;
  };
  trends: {
    comparedToPreviousPeriod: {
      hoursDiff: number;
      attendanceRateDiff: number;
    };
  };
}

/**
 * Date range for queries
 */
export interface DateRange {
  startDate: Date;
  endDate: Date;
}

/**
 * Attendance Service
 * Handles attendance records, timesheets, and analytics using raw SQL
 */
export class AttendanceService {
  private readonly MAX_DATE_RANGE_DAYS = 90;

  /**
   * Validate and parse date range
   */
  private parseDateRange(startDateStr: string, endDateStr: string): DateRange {
    const startDate = new Date(startDateStr);
    const endDate = new Date(endDateStr);

    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
      throw new ValidationError('Invalid date format. Use YYYY-MM-DD');
    }

    startDate.setHours(0, 0, 0, 0);
    endDate.setHours(23, 59, 59, 999);

    if (startDate > endDate) {
      throw new ValidationError('Start date must be before end date');
    }

    const diffTime = Math.abs(endDate.getTime() - startDate.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays > this.MAX_DATE_RANGE_DAYS) {
      throw new ValidationError(
        `Date range too large. Maximum is ${this.MAX_DATE_RANGE_DAYS} days`
      );
    }

    return { startDate, endDate };
  }

  /**
   * Get attendance history for a user using raw SQL
   */
  async getAttendanceHistory(
    userId: string,
    startDateStr: string,
    endDateStr: string
  ): Promise<AttendanceRecord[]> {
    this.parseDateRange(startDateStr, endDateStr);

    // Get user email
    const userQuery = `SELECT [email] FROM [dbo].[users] WHERE [_id] = '${userId}'`;
    const userResult: any[] = await prisma.$queryRawUnsafe(userQuery);
    const userEmail = userResult[0]?.email;

    if (!userEmail) {
      return [];
    }

    // Fetch attendance data from ATT_data table using raw SQL with correct column names
    const attendanceQuery = `
      SELECT [Date], [Billable Hours], [Non-Billable Hours], [Total Hours], [Tasks completed]
      FROM [dbo].[ATT_data]
      WHERE [users] = '${userId}'
      AND CAST([Date] AS DATE) BETWEEN '${startDateStr}' AND '${endDateStr}'
      ORDER BY [Date] DESC
    `;
    const attendanceData: any[] = await prisma.$queryRawUnsafe(attendanceQuery);

    // Fetch performance data for the same period with correct column names
    const performanceQuery = `
      SELECT [Date], [count_of_tasks_completed], [ProjectTask]
      FROM [dbo].[userLevelAnalysis]
      WHERE [Users] = '${userId}'
      AND CAST([Date] AS DATE) BETWEEN '${startDateStr}' AND '${endDateStr}'
    `;
    const performanceData: any[] = await prisma.$queryRawUnsafe(performanceQuery);

    // Create a map of performance data by date
    const performanceMap = new Map<string, any>();
    performanceData.forEach((record) => {
      const dateKey = record.Date ? new Date(record.Date).toISOString().split('T')[0] : '';
      if (dateKey) {
        performanceMap.set(dateKey, record);
      }
    });

    // Map to AttendanceRecord format
    const records: AttendanceRecord[] = attendanceData.map((attendance) => {
      const dateKey = attendance.Date ? new Date(attendance.Date).toISOString().split('T')[0] : '';
      const performance = performanceMap.get(dateKey);

      const workHours = attendance['Total Hours'] ?? 0;
      const billableHours = attendance['Billable Hours'] ?? 0;
      const nonBillableHours = attendance['Non-Billable Hours'] ?? 0;

      return {
        date: dateKey,
        status: 'present',
        workHours: Math.round(workHours * 100) / 100,
        breakHours: 0,
        billableHours: Math.round(billableHours * 100) / 100,
        nonBillableHours: Math.round(nonBillableHours * 100) / 100,
        tasksCompleted:
          attendance['Tasks completed'] ??
          (performance ? Math.round(performance.count_of_tasks_completed ?? 0) : undefined),
      };
    });

    return records;
  }

  /**
   * Get current week's timesheet
   */
  async getWeeklyTimesheet(userId: string): Promise<WeeklyTimesheet> {
    const today = new Date();
    const dayOfWeek = today.getDay();

    const weekStart = new Date(today);
    weekStart.setDate(today.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));
    weekStart.setHours(0, 0, 0, 0);

    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 6);
    weekEnd.setHours(23, 59, 59, 999);

    const startStr = weekStart.toISOString().split('T')[0];
    const endStr = weekEnd.toISOString().split('T')[0];

    const days = await this.getAttendanceHistory(userId, startStr, endStr);

    const presentDays = days.filter((d) => d.status === 'present').length;
    const absentDays = days.filter((d) => d.status === 'absent').length;
    const leaveDays = days.filter((d) => d.status === 'leave').length;

    const totalWorkHours = days.reduce((sum, d) => sum + d.workHours, 0);
    const totalBillableHours = days.reduce((sum, d) => sum + d.billableHours, 0);
    const totalNonBillableHours = days.reduce((sum, d) => sum + d.nonBillableHours, 0);

    const averageHoursPerDay = days.length > 0 ? totalWorkHours / days.length : 0;

    return {
      weekStart: startStr,
      weekEnd: endStr,
      days,
      summary: {
        totalDays: days.length,
        presentDays,
        absentDays,
        leaveDays,
        totalWorkHours: Math.round(totalWorkHours * 100) / 100,
        totalBillableHours: Math.round(totalBillableHours * 100) / 100,
        totalNonBillableHours: Math.round(totalNonBillableHours * 100) / 100,
        averageHoursPerDay: Math.round(averageHoursPerDay * 100) / 100,
      },
    };
  }

  /**
   * Get attendance analytics for a user
   */
  async getAttendanceAnalytics(userId: string, days: number = 30): Promise<AttendanceAnalytics> {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(endDate.getDate() - days);

    const startStr = startDate.toISOString().split('T')[0];
    const endStr = endDate.toISOString().split('T')[0];

    const records = await this.getAttendanceHistory(userId, startStr, endStr);

    let workingDays = 0;
    const currentDate = new Date(startDate);
    while (currentDate <= endDate) {
      const dayOfWeek = currentDate.getDay();
      if (dayOfWeek !== 0 && dayOfWeek !== 6) {
        workingDays++;
      }
      currentDate.setDate(currentDate.getDate() + 1);
    }

    const daysWorked = records.filter((r) => r.status === 'present').length;
    const daysAbsent = records.filter((r) => r.status === 'absent').length;
    const daysOnLeave = records.filter((r) => r.status === 'leave').length;

    const attendanceRate = workingDays > 0 ? (daysWorked / workingDays) * 100 : 0;

    const totalHoursWorked = records.reduce((sum, r) => sum + r.workHours, 0);
    const totalBillableHours = records.reduce((sum, r) => sum + r.billableHours, 0);
    const totalNonBillableHours = records.reduce((sum, r) => sum + r.nonBillableHours, 0);

    const averageHoursPerDay = daysWorked > 0 ? totalHoursWorked / daysWorked : 0;
    const billableRatio = totalHoursWorked > 0 ? (totalBillableHours / totalHoursWorked) * 100 : 0;

    const targetHours = 8;
    const targetHoursMet = records.filter((r) => r.workHours >= targetHours).length;
    const consistencyScore = workingDays > 0 ? (targetHoursMet / workingDays) * 100 : 0;

    const prevEndDate = new Date(startDate);
    const prevStartDate = new Date(startDate);
    prevStartDate.setDate(prevStartDate.getDate() - days);

    const prevRecords = await this.getAttendanceHistory(
      userId,
      prevStartDate.toISOString().split('T')[0],
      prevEndDate.toISOString().split('T')[0]
    );

    const prevTotalHours = prevRecords.reduce((sum, r) => sum + r.workHours, 0);
    const prevDaysWorked = prevRecords.filter((r) => r.status === 'present').length;
    const prevWorkingDays = workingDays;

    const hoursDiff = totalHoursWorked - prevTotalHours;
    const prevAttendanceRate = prevWorkingDays > 0 ? (prevDaysWorked / prevWorkingDays) * 100 : 0;
    const attendanceRateDiff = attendanceRate - prevAttendanceRate;

    return {
      period: {
        startDate: startStr,
        endDate: endStr,
        totalDays: days,
        workingDays,
      },
      attendance: {
        daysWorked,
        daysAbsent,
        daysOnLeave,
        attendanceRate: Math.round(attendanceRate * 100) / 100,
      },
      hours: {
        averageHoursPerDay: Math.round(averageHoursPerDay * 100) / 100,
        totalHoursWorked: Math.round(totalHoursWorked * 100) / 100,
        totalBillableHours: Math.round(totalBillableHours * 100) / 100,
        totalNonBillableHours: Math.round(totalNonBillableHours * 100) / 100,
        billableRatio: Math.round(billableRatio * 100) / 100,
      },
      consistency: {
        targetHoursMet,
        consistencyScore: Math.round(consistencyScore * 100) / 100,
      },
      trends: {
        comparedToPreviousPeriod: {
          hoursDiff: Math.round(hoursDiff * 100) / 100,
          attendanceRateDiff: Math.round(attendanceRateDiff * 100) / 100,
        },
      },
    };
  }

  /**
   * Check if user has attendance records
   */
  async hasAttendanceRecords(userId: string): Promise<boolean> {
    try {
      const query = `SELECT COUNT(*) as count FROM [dbo].[ATT_data] WHERE [users] = '${userId}'`;
      const result: any[] = await prisma.$queryRawUnsafe(query);
      return result[0]?.count > 0;
    } catch (error) {
      return false;
    }
  }

  /**
   * Get attendance summary for a specific month
   */
  async getMonthlySummary(
    userId: string,
    year: number,
    month: number
  ): Promise<{
    year: number;
    month: number;
    totalDays: number;
    presentDays: number;
    totalHours: number;
    averageHours: number;
  }> {
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0);

    const records = await this.getAttendanceHistory(
      userId,
      startDate.toISOString().split('T')[0],
      endDate.toISOString().split('T')[0]
    );

    const presentDays = records.filter((r) => r.status === 'present').length;
    const totalHours = records.reduce((sum, r) => sum + r.workHours, 0);

    return {
      year,
      month,
      totalDays: records.length,
      presentDays,
      totalHours: Math.round(totalHours * 100) / 100,
      averageHours: presentDays > 0 ? Math.round((totalHours / presentDays) * 100) / 100 : 0,
    };
  }
}

export const attendanceService = new AttendanceService();
export default attendanceService;
