import React from 'react';
import {
  Card,
  Statistic,
  Row,
  Col,
  Skeleton,
  Badge,
  Progress,
  Space,
  Typography,
  Tooltip,
} from 'antd';
import {
  CheckCircleOutlined,
  ClockCircleOutlined,
  ExclamationCircleOutlined,
  DollarOutlined,
  CoffeeOutlined,
  PieChartOutlined,
  ArrowUpOutlined,
  ArrowDownOutlined,
  MinusOutlined,
} from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../lib/api';
import { useAuth } from '../../contexts/AuthContext';

const { Text } = Typography;

interface TodaySummaryData {
  summary: {
    tasksCompleted: number;
    hoursWorked: number;
    qcTasksCompleted: number;
    errorRate: number;
    billableHours: number;
    nonBillableHours: number;
    productivePercentage: number;
  };
  trends: {
    tasksDiff: number;
    tasksPercentage: number;
    hoursDiff: number;
    hoursPercentage: number;
    errorRateDiff: number;
  };
  comparisonDate: string;
}

interface MetricCardProps {
  title: string;
  value: number;
  suffix?: string;
  precision?: number;
  icon: React.ReactNode;
  color: string;
  trend?: number;
  trendValue?: number;
  target?: number;
  loading?: boolean;
}

const MetricCard: React.FC<MetricCardProps> = ({
  title,
  value,
  suffix,
  precision = 0,
  icon,
  color,
  trend,
  trendValue,
  target,
  loading,
}) => {
  if (loading) {
    return (
      <Card style={{ height: '100%' }}>
        <Skeleton active paragraph={{ rows: 2 }} />
      </Card>
    );
  }

  const getTrendIcon = () => {
    if (trend === undefined || trend === 0) return <MinusOutlined style={{ color: '#999' }} />;
    if (trend > 0) return <ArrowUpOutlined style={{ color: '#52c41a' }} />;
    return <ArrowDownOutlined style={{ color: '#cf1322' }} />;
  };

  const getTrendColor = () => {
    if (trend === undefined || trend === 0) return '#999';
    // For error rate, down is good
    if (title === 'Error Rate') {
      return trend > 0 ? '#cf1322' : '#52c41a';
    }
    return trend > 0 ? '#52c41a' : '#cf1322';
  };

  const progressPercent =
    target && target > 0 ? Math.min(100, Math.round((value / target) * 100)) : 0;

  return (
    <Card style={{ height: '100%' }} bodyStyle={{ padding: 20 }}>
      <Space direction="vertical" style={{ width: '100%' }} size="small">
        <Space style={{ marginBottom: 8 }}>
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: 8,
              background: color,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff',
              fontSize: 20,
            }}
          >
            {icon}
          </div>
          <Text type="secondary" style={{ fontSize: 14 }}>
            {title}
          </Text>
        </Space>

        <Statistic
          value={value}
          suffix={suffix}
          precision={precision}
          valueStyle={{ fontSize: 28, fontWeight: 600, color }}
        />

        {trend !== undefined && (
          <Tooltip
            title={`vs yesterday: ${trendValue !== undefined ? Math.abs(trendValue).toFixed(1) : ''}`}
          >
            <Space size="small">
              <Badge
                count={getTrendIcon()}
                style={{ backgroundColor: 'transparent', color: getTrendColor() }}
              />
              <Text style={{ color: getTrendColor(), fontSize: 12 }}>
                {Math.abs(trend).toFixed(1)}%
              </Text>
              <Text type="secondary" style={{ fontSize: 12 }}>
                vs yesterday
              </Text>
            </Space>
          </Tooltip>
        )}

        {target && target > 0 && (
          <div style={{ marginTop: 8 }}>
            <Progress percent={progressPercent} size="small" strokeColor={color} showInfo={false} />
            <Text type="secondary" style={{ fontSize: 11 }}>
              Target: {target}
              {suffix}
            </Text>
          </div>
        )}
      </Space>
    </Card>
  );
};

export const TodaySummary: React.FC = () => {
  const { user } = useAuth();

  const { data, isLoading, error } = useQuery({
    queryKey: ['todaySummary', user?.id],
    queryFn: async () => {
      console.log('[TodaySummary] Fetching performance data for user:', user?.id);
      try {
        const response = await apiClient.get('/performance/today');
        console.log('[TodaySummary] API Response:', response.data);
        if (response.data.success) {
          console.log('[TodaySummary] Data received:', response.data.data);
          return response.data.data as TodaySummaryData;
        } else {
          console.error('[TodaySummary] API returned error:', response.data);
          throw new Error('API returned unsuccessful response');
        }
      } catch (err) {
        console.error('[TodaySummary] Error fetching data:', err);
        throw err;
      }
    },
    staleTime: 60 * 1000, // 1 minute
    refetchInterval: 60 * 1000, // Auto-refresh every 60 seconds
    enabled: !!user, // Only fetch when user is available
  });

  console.log('[TodaySummary] Current state:', { isLoading, error: error?.message, data });

  if (error) {
    console.error('[TodaySummary] Rendering error state:', error);
    return (
      <Card title="Today's Summary" style={{ marginBottom: 24 }}>
        <Text type="danger">
          Failed to load today's summary. Error: {(error as Error)?.message}
        </Text>
      </Card>
    );
  }

  const summary = data?.summary;
  const trends = data?.trends;

  const metrics = [
    {
      title: 'Tasks Completed',
      value: summary?.tasksCompleted || 0,
      icon: <CheckCircleOutlined />,
      color: '#52c41a',
      trend: trends?.tasksPercentage,
      trendValue: trends?.tasksDiff,
      target: 50,
    },
    {
      title: 'Hours Worked',
      value: summary?.hoursWorked || 0,
      suffix: 'h',
      precision: 1,
      icon: <ClockCircleOutlined />,
      color: '#1890ff',
      trend: trends?.hoursPercentage,
      trendValue: trends?.hoursDiff,
      target: 8,
    },
    {
      title: 'Error Rate',
      value: summary?.errorRate || 0,
      suffix: '%',
      precision: 1,
      icon: <ExclamationCircleOutlined />,
      color: summary?.errorRate && summary.errorRate > 5 ? '#cf1322' : '#faad14',
      trend: trends?.errorRateDiff,
      trendValue: trends?.errorRateDiff,
    },
    {
      title: 'Billable Hours',
      value: summary?.billableHours || 0,
      suffix: 'h',
      precision: 1,
      icon: <DollarOutlined />,
      color: '#722ed1',
      target: 7,
    },
    {
      title: 'Non-Billable',
      value: summary?.nonBillableHours || 0,
      suffix: 'h',
      precision: 1,
      icon: <CoffeeOutlined />,
      color: '#fa8c16',
    },
    {
      title: 'Productive %',
      value: summary?.productivePercentage || 0,
      suffix: '%',
      precision: 1,
      icon: <PieChartOutlined />,
      color:
        summary?.productivePercentage && summary.productivePercentage >= 90 ? '#52c41a' : '#faad14',
      target: 90,
    },
  ];

  return (
    <div style={{ marginBottom: 24 }}>
      <Row gutter={[16, 16]}>
        {metrics.map((metric, index) => (
          <Col xs={24} sm={12} lg={8} xl={4} key={index}>
            <MetricCard {...metric} loading={isLoading} />
          </Col>
        ))}
      </Row>
    </div>
  );
};

export default TodaySummary;
