import React from 'react';
import { Card, Statistic, Row, Col, Skeleton, Progress, Space, Typography } from 'antd';
import {
  ClockCircleOutlined,
  CalendarOutlined,
  PercentageOutlined,
  TrophyOutlined,
  ArrowUpOutlined,
  ArrowDownOutlined,
  MinusOutlined,
} from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../lib/api';

const { Text } = Typography;

interface AttendanceAnalytics {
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

interface AttendanceSummaryProps {
  days?: number;
}

export const AttendanceSummary: React.FC<AttendanceSummaryProps> = ({ days = 30 }) => {
  const { data, isLoading } = useQuery({
    queryKey: ['attendanceAnalytics', days],
    queryFn: async () => {
      const response = await apiClient.get('/attendance/analytics', {
        params: { days },
      });
      return response.data.data as AttendanceAnalytics;
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  if (isLoading) {
    return (
      <Row gutter={[16, 16]}>
        {[1, 2, 3, 4].map((i) => (
          <Col xs={24} sm={12} lg={6} key={i}>
            <Card>
              <Skeleton active paragraph={{ rows: 2 }} />
            </Card>
          </Col>
        ))}
      </Row>
    );
  }

  const analytics = data;

  if (!analytics) {
    return (
      <Card>
        <Text type="secondary">No attendance data available</Text>
      </Card>
    );
  }

  const getTrendIcon = (value: number) => {
    if (value > 0) return <ArrowUpOutlined style={{ color: '#52c41a' }} />;
    if (value < 0) return <ArrowDownOutlined style={{ color: '#cf1322' }} />;
    return <MinusOutlined style={{ color: '#999' }} />;
  };

  const stats = [
    {
      title: 'Average Hours/Day',
      value: analytics.hours.averageHoursPerDay,
      suffix: 'hrs',
      precision: 1,
      icon: <ClockCircleOutlined />,
      color: '#1890ff',
      trend: analytics.hours.averageHoursPerDay >= 8 ? 'up' : 'down',
      description: analytics.consistency.averageLoginTime
        ? `Login: ${analytics.consistency.averageLoginTime}`
        : undefined,
    },
    {
      title: 'Days Worked',
      value: analytics.attendance.daysWorked,
      suffix: `/${analytics.period.workingDays}`,
      icon: <CalendarOutlined />,
      color: '#52c41a',
      trendValue: analytics.attendance.attendanceRate,
      description: `${analytics.attendance.attendanceRate.toFixed(1)}% attendance rate`,
    },
    {
      title: 'Billable Ratio',
      value: analytics.hours.billableRatio,
      suffix: '%',
      precision: 1,
      icon: <PercentageOutlined />,
      color: '#722ed1',
      progress: analytics.hours.billableRatio,
      description: `${analytics.hours.totalBillableHours.toFixed(1)}h / ${analytics.hours.totalHoursWorked.toFixed(1)}h`,
    },
    {
      title: 'Consistency Score',
      value: analytics.consistency.consistencyScore,
      suffix: '%',
      precision: 1,
      icon: <TrophyOutlined />,
      color: analytics.consistency.consistencyScore >= 80 ? '#52c41a' : '#faad14',
      progress: analytics.consistency.consistencyScore,
      description: `${analytics.consistency.targetHoursMet} days met 8h target`,
    },
  ];

  return (
    <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
      {stats.map((stat, index) => (
        <Col xs={24} sm={12} lg={6} key={index}>
          <Card style={{ height: '100%' }}>
            <Space direction="vertical" style={{ width: '100%' }} size="small">
              <Space>
                <div
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 8,
                    background: stat.color,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#fff',
                    fontSize: 20,
                  }}
                >
                  {stat.icon}
                </div>
                <Text type="secondary" style={{ fontSize: 14 }}>
                  {stat.title}
                </Text>
              </Space>

              <Statistic
                value={stat.value}
                suffix={stat.suffix}
                precision={stat.precision || 0}
                valueStyle={{ fontSize: 28, fontWeight: 600, color: stat.color }}
              />

              {stat.progress !== undefined && (
                <Progress
                  percent={Math.round(stat.progress)}
                  size="small"
                  strokeColor={stat.color}
                  showInfo={false}
                />
              )}

              {stat.description && (
                <Text type="secondary" style={{ fontSize: 12 }}>
                  {stat.description}
                </Text>
              )}

              {stat.trendValue !== undefined && (
                <Space size="small">
                  {getTrendIcon(stat.trendValue)}
                  <Text style={{ fontSize: 12 }}>{stat.trendValue.toFixed(1)}%</Text>
                </Space>
              )}
            </Space>
          </Card>
        </Col>
      ))}
    </Row>
  );
};

export default AttendanceSummary;
