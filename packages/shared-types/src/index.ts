// Base types shared between frontend and backend

// User types
export interface User {
  _id: string;
  email: string;
  name: string;
  team: string;
  center: string;
  role: 'agent' | 'manager' | 'admin';
}

// Agent types
export interface AgentProfile {
  id: string;
  userId: string;
  name: string;
  email: string;
  team: string;
  center: string;
  designation: string;
  joinDate: string;
}

// Performance types
export interface PerformanceMetrics {
  productiveTime: number;
  activeTime: number;
  idleTime: number;
  breakTime: number;
  productivePercentage: number;
}

export interface PerformanceSummary {
  agentId: string;
  date: string;
  metrics: PerformanceMetrics;
  score: number;
}

export interface PerformanceTrend {
  date: string;
  productivePercentage: number;
  score: number;
}

export interface ProjectBreakdown {
  projectId: string;
  projectName: string;
  timeSpent: number;
  percentage: number;
}

// Attendance types
export interface AttendanceRecord {
  id: string;
  agentId: string;
  date: string;
  status: 'present' | 'absent' | 'leave' | 'half-day';
  loginTime?: string;
  logoutTime?: string;
  workHours: number;
}

export interface AttendanceStats {
  totalDays: number;
  presentDays: number;
  absentDays: number;
  leaveDays: number;
  attendancePercentage: number;
}

// Project types
export interface Project {
  id: string;
  name: string;
  description?: string;
  client?: string;
  startDate?: string;
  endDate?: string;
  status: 'active' | 'inactive' | 'completed';
}

export interface AgentProject {
  projectId: string;
  projectName: string;
  assignedDate: string;
  role?: string;
  status: 'active' | 'inactive';
}

// Auth types
export interface LoginCredentials {
  email: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface JwtPayload {
  userId: string;
  email: string;
  role: string;
}

// API Response types
export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export interface ApiError {
  success: false;
  error: string;
  code?: string;
}

// Dashboard types
export interface DashboardSummary {
  todayPerformance: PerformanceSummary;
  weeklyAverage: number;
  monthlyAverage: number;
  attendanceStreak: number;
  projectCount: number;
}
