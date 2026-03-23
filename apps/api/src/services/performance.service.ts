import prisma from '../config/database';

/**
 * Daily performance metrics
 */
export interface PerformanceMetrics {
  date: Date;
  tasksCompleted: number;
  hoursWorked: number;
  qcTasksCompleted: number;
  errorRate: number;
  billableHours: number;
  nonBillableHours: number;
}

/**
 * Today's performance summary
 */
export interface TodaySummary {
  tasksCompleted: number;
  hoursWorked: number;
  qcTasksCompleted: number;
  errorRate: number;
  billableHours: number;
  nonBillableHours: number;
  productivePercentage: number;
}

/**
 * Trend comparison data
 */
export interface TrendComparison {
  tasksDiff: number;
  tasksPercentage: number;
  hoursDiff: number;
  hoursPercentage: number;
  errorRateDiff: number;
}

/**
 * Today's summary response
 */
export interface TodaySummaryResponse {
  summary: TodaySummary;
  trends: TrendComparison;
  comparisonDate: Date;
}

/**
 * Daily trend data point
 */
export interface TrendDataPoint {
  date: string;
  tasksCompleted: number;
  hoursWorked: number;
  qcTasksCompleted: number;
  errorRate: number;
  billableHours: number;
  nonBillableHours: number;
}

/**
 * Project performance breakdown
 */
export interface ProjectPerformance {
  projectId: string;
  projectName: string;
  tasksCompleted: number;
  hoursWorked: number;
  errorRate: number;
  qcTasksCompleted: number;
}

/**
 * Performance Service
 * Handles performance metrics, summaries, and trends using raw SQL
 */
export class PerformanceService {
  /**
   * Get today's performance summary for a user
   * Compares with yesterday's data
   * @param userId - User ID to get summary for
   * @returns Today's summary with trend comparison
   */
  async getTodaySummary(userId: string): Promise<TodaySummaryResponse> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    const todayStr = today.toISOString().split('T')[0];
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    // Get today's data from userLevelAnalysis using raw SQL
    const todayAnalysisQuery = `
      SELECT [table], [Date], [Users], [ProjectTask], [Upload], [count_of_tasks_completed], [Number_of_hours_Worked], [count_of_qctasks_completed]
      FROM [dbo].[userLevelAnalysis]
      WHERE [Users] = '${userId}'
      AND CAST([Date] AS DATE) = '${todayStr}'
    `;
    const todayAnalysis: any[] = await prisma.$queryRawUnsafe(todayAnalysisQuery);

    // Get yesterday's data for comparison
    const yesterdayAnalysisQuery = `
      SELECT [table], [Date], [Users], [ProjectTask], [Upload], [count_of_tasks_completed], [Number_of_hours_Worked], [count_of_qctasks_completed]
      FROM [dbo].[userLevelAnalysis]
      WHERE [Users] = '${userId}'
      AND CAST([Date] AS DATE) = '${yesterdayStr}'
    `;
    const yesterdayAnalysis: any[] = await prisma.$queryRawUnsafe(yesterdayAnalysisQuery);

    // Get today's attendance data for Billable Hours
    const todayAttendanceQuery = `
      SELECT [Date], [users], [Billable Hours], [Non-Billable Hours], [Total Hours]
      FROM [dbo].[ATT_data]
      WHERE [users] = '${userId}'
      AND CAST([Date] AS DATE) = '${todayStr}'
    `;
    const todayAttendance: any[] = await prisma.$queryRawUnsafe(todayAttendanceQuery);

    // Calculate today's metrics
    const todayMetrics = this.calculateMetrics(todayAnalysis, todayAttendance);

    // Calculate yesterday's metrics
    const yesterdayMetrics = this.calculateMetrics(yesterdayAnalysis, []);

    // Calculate trends
    const trends = this.calculateTrends(todayMetrics, yesterdayMetrics);

    return {
      summary: todayMetrics,
      trends,
      comparisonDate: yesterday,
    };
  }

  /**
   * Get performance trends for the last N days
   * @param userId - User ID to get trends for
   * @param days - Number of days to fetch (default 30)
   * @returns Array of daily performance data
   */
  async getTrends(userId: string, days: number = 30): Promise<TrendDataPoint[]> {
    const endDate = new Date();
    endDate.setHours(0, 0, 0, 0);

    const startDate = new Date(endDate);
    startDate.setDate(startDate.getDate() - days);

    const startDateStr = startDate.toISOString().split('T')[0];
    const endDateStr = endDate.toISOString().split('T')[0];

    // Get user level analysis data using raw SQL
    const analysisQuery = `
      SELECT [table], [Date], [Users], [ProjectTask], [Upload], [count_of_tasks_completed], [Number_of_hours_Worked], [count_of_qctasks_completed]
      FROM [dbo].[userLevelAnalysis]
      WHERE [Users] = '${userId}'
      AND CAST([Date] AS DATE) BETWEEN '${startDateStr}' AND '${endDateStr}'
      ORDER BY [Date] ASC
    `;
    const analysisData: any[] = await prisma.$queryRawUnsafe(analysisQuery);

    // Get attendance data for the period
    const attendanceQuery = `
      SELECT [Date], [users], [Billable Hours], [Non-Billable Hours], [Total Hours]
      FROM [dbo].[ATT_data]
      WHERE [users] = '${userId}'
      AND CAST([Date] AS DATE) BETWEEN '${startDateStr}' AND '${endDateStr}'
    `;
    const attendanceData: any[] = await prisma.$queryRawUnsafe(attendanceQuery);

    // Group data by date
    const dailyData = new Map<string, { analysis: any[]; attendance: any[] }>();

    // Initialize all dates in range
    for (let i = 0; i < days; i++) {
      const date = new Date(startDate);
      date.setDate(date.getDate() + i);
      const dateKey = date.toISOString().split('T')[0];
      dailyData.set(dateKey, { analysis: [], attendance: [] });
    }

    // Group analysis data
    analysisData.forEach((item) => {
      const dateKey = item.Date ? new Date(item.Date).toISOString().split('T')[0] : '';
      if (dateKey) {
        const existing = dailyData.get(dateKey) || { analysis: [], attendance: [] };
        existing.analysis.push(item);
        dailyData.set(dateKey, existing);
      }
    });

    // Group attendance data
    attendanceData.forEach((item) => {
      const dateKey = item.Date ? new Date(item.Date).toISOString().split('T')[0] : '';
      if (dateKey) {
        const existing = dailyData.get(dateKey) || { analysis: [], attendance: [] };
        existing.attendance.push(item);
        dailyData.set(dateKey, existing);
      }
    });

    // Convert to array of data points
    const trends: TrendDataPoint[] = [];

    dailyData.forEach((data, dateKey) => {
      const metrics = this.calculateMetrics(data.analysis, data.attendance);

      trends.push({
        date: dateKey,
        tasksCompleted: metrics.tasksCompleted,
        hoursWorked: metrics.hoursWorked,
        qcTasksCompleted: metrics.qcTasksCompleted,
        errorRate: metrics.errorRate,
        billableHours: metrics.billableHours,
        nonBillableHours: metrics.nonBillableHours,
      });
    });

    // Sort by date ascending
    return trends.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }

  /**
   * Get performance breakdown by project
   * @param userId - User ID to get breakdown for
   * @param days - Number of days to look back (default 30)
   * @returns Array of project performance data
   */
  async getProjectBreakdown(userId: string, days: number = 30): Promise<ProjectPerformance[]> {
    const endDate = new Date();
    endDate.setHours(0, 0, 0, 0);

    const startDate = new Date(endDate);
    startDate.setDate(startDate.getDate() - days);

    const startDateStr = startDate.toISOString().split('T')[0];
    const endDateStr = endDate.toISOString().split('T')[0];

    // Get user level analysis data using raw SQL
    const analysisQuery = `
      SELECT [table], [ProjectTask], [count_of_tasks_completed], [Number_of_hours_Worked], [count_of_qctasks_completed]
      FROM [dbo].[userLevelAnalysis]
      WHERE [Users] = '${userId}'
      AND CAST([Date] AS DATE) BETWEEN '${startDateStr}' AND '${endDateStr}'
    `;
    const analysisData: any[] = await prisma.$queryRawUnsafe(analysisQuery);

    // Group by project (using table as project identifier)
    const projectMap = new Map<string, ProjectPerformance>();

    analysisData.forEach((item) => {
      const projectId = item.table ?? 'unassigned';
      const projectName = item.table ?? 'Unassigned';

      const existing = projectMap.get(projectId) || {
        projectId,
        projectName,
        tasksCompleted: 0,
        hoursWorked: 0,
        errorRate: 0,
        qcTasksCompleted: 0,
      };

      // Accumulate metrics
      existing.tasksCompleted += Math.round(item.count_of_tasks_completed ?? 0);
      existing.hoursWorked += item.Number_of_hours_Worked ?? 0;
      existing.qcTasksCompleted += item.count_of_qctasks_completed ?? 0;

      projectMap.set(projectId, existing);
    });

    // Convert to array and sort by tasks completed descending
    return Array.from(projectMap.values()).sort((a, b) => b.tasksCompleted - a.tasksCompleted);
  }

  /**
   * Calculate metrics from raw data
   * @param analysisData - User level analysis records
   * @param attendanceData - Attendance records
   * @returns Calculated metrics
   */
  private calculateMetrics(analysisData: any[], attendanceData: any[]): TodaySummary {
    // Sum up tasks from count_of_tasks_completed field
    const tasksCompleted = analysisData.reduce(
      (sum, item) => sum + (item.count_of_tasks_completed ?? 0),
      0
    );

    // Sum up QC tasks
    const qcTasksCompleted = analysisData.reduce(
      (sum, item) => sum + (item.count_of_qctasks_completed ?? 0),
      0
    );

    // Calculate hours from analysis data (Number_of_hours_Worked)
    const hoursWorked = analysisData.reduce(
      (sum, item) => sum + (item.Number_of_hours_Worked ?? 0),
      0
    );

    // Calculate billable vs Non-Billable from ATT_data
   const billableHours = attendanceData.reduce((sum, item) => sum + (item.billableHours ?? 0), 0);
const nonBillableHours = attendanceData.reduce((sum, item) => sum + (item.nonBillableHours ?? 0), 0);

    // Calculate error rate (placeholder - would come from actual error data)
    const errorRate = 0;

    // Calculate productive percentage
    const totalHours = billableHours + nonBillableHours;
    const productivePercentage = totalHours > 0 ? (billableHours / totalHours) * 100 : 0;

    return {
      tasksCompleted: Math.round(tasksCompleted),
      hoursWorked: Math.round(hoursWorked * 100) / 100,
      qcTasksCompleted,
      errorRate: Math.round(errorRate * 100) / 100,
      billableHours: Math.round(billableHours * 100) / 100,
      nonBillableHours: Math.round(nonBillableHours * 100) / 100,
      productivePercentage: Math.round(productivePercentage * 100) / 100,
    };
  }

  /**
   * Calculate trend comparison between two periods
   * @param current - Current period metrics
   * @param previous - Previous period metrics
   * @returns Trend comparison data
   */
  private calculateTrends(current: TodaySummary, previous: TodaySummary): TrendComparison {
    const tasksDiff = current.tasksCompleted - previous.tasksCompleted;
    const tasksPercentage =
      previous.tasksCompleted > 0 ? (tasksDiff / previous.tasksCompleted) * 100 : 0;

    const hoursDiff = current.hoursWorked - previous.hoursWorked;
    const hoursPercentage = previous.hoursWorked > 0 ? (hoursDiff / previous.hoursWorked) * 100 : 0;

    const errorRateDiff = current.errorRate - previous.errorRate;

    return {
      tasksDiff: Math.round(tasksDiff),
      tasksPercentage: Math.round(tasksPercentage * 100) / 100,
      hoursDiff: Math.round(hoursDiff * 100) / 100,
      hoursPercentage: Math.round(hoursPercentage * 100) / 100,
      errorRateDiff: Math.round(errorRateDiff * 100) / 100,
    };
  }

  /**
   * Get performance summary for date range
   * @param userId - User ID
   * @param startDate - Start date
   * @param endDate - End date
   * @returns Aggregated metrics for the period
   */
  async getPeriodSummary(
    userId: string,
    startDate: Date,
    endDate: Date
  ): Promise<TodaySummary & { daysWithData: number }> {
    const startDateStr = startDate.toISOString().split('T')[0];
    const endDateStr = endDate.toISOString().split('T')[0];

    const analysisQuery = `
      SELECT [table], [Date], [count_of_tasks_completed], [Number_of_hours_Worked], [count_of_qctasks_completed]
      FROM [dbo].[userLevelAnalysis]
      WHERE [Users] = '${userId}'
      AND CAST([Date] AS DATE) BETWEEN '${startDateStr}' AND '${endDateStr}'
    `;
    const analysisData: any[] = await prisma.$queryRawUnsafe(analysisQuery);

    const attendanceQuery = `
      SELECT [Date], [Billable Hours] AS billableHours, [Non-Billable Hours] AS nonBillableHours, [Total Hours] AS totalHours
      FROM [dbo].[ATT_data]
      WHERE [users] = '${userId}'
      AND CAST([Date] AS DATE) BETWEEN '${startDateStr}' AND '${endDateStr}'
    `;
    const attendanceData: any[] = await prisma.$queryRawUnsafe(attendanceQuery);

    const metrics = this.calculateMetrics(analysisData, attendanceData);

    // Count unique days with data
    const uniqueDays = new Set(
      analysisData.map((item) =>
        item.Date ? new Date(item.Date).toISOString().split('T')[0] : null
      )
    ).size;

    return {
      ...metrics,
      daysWithData: uniqueDays,
    };
  }
}

// Export singleton instance
export const performanceService = new PerformanceService();
export default performanceService;
