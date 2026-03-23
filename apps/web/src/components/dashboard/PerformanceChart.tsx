import React, { useState } from 'react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  ComposedChart,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Area,
} from 'recharts';
import { Card, Radio, Space, Typography, Skeleton, Alert, Segmented } from 'antd';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../lib/api';
import { useAuth } from '../../contexts/AuthContext';

const { Title, Text } = Typography;

type ChartType = 'line' | 'bar' | 'combined';
type TimeRange = 7 | 30 | 90;

interface TrendDataPoint {
  date: string;
  tasksCompleted: number;
  hoursWorked: number;
  qcTasksCompleted: number;
  errorRate: number;
  billableHours: number;
  nonBillableHours: number;
}

interface PerformanceChartProps {
  className?: string;
}

export const PerformanceChart: React.FC<PerformanceChartProps> = ({ className }) => {
  const { user } = useAuth();
  const [chartType, setChartType] = useState<ChartType>('line');
  const [timeRange, setTimeRange] = useState<TimeRange>(30);

  const { data, isLoading, error } = useQuery({
    queryKey: ['performanceTrends', user?.id, timeRange],
    queryFn: async () => {
      const response = await apiClient.get('/performance/trends', {
        params: { days: timeRange },
      });
      return response.data.data.trends as TrendDataPoint[];
    },
    enabled: !!user,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Format date for display (e.g., "Jan 15")
  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  // Format full date for tooltip
  const formatFullDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  // Transform data for chart
  const chartData =
    data?.map((item) => ({
      ...item,
      formattedDate: formatDate(item.date),
      fullDate: formatFullDate(item.date),
    })) || [];

  const CustomTooltip = ({
    active,
    payload,
    label,
  }: {
    active?: boolean;
    payload?: Array<{ color: string; name: string; value: number }>;
    label?: string;
  }) => {
    if (active && payload && payload.length) {
      const dataPoint = chartData.find((d) => d.formattedDate === label);
      return (
        <Card size="small" style={{ border: '1px solid #f0f0f0' }}>
          <Text strong>{dataPoint?.fullDate || label}</Text>
          <div style={{ marginTop: 8 }}>
            {payload.map((entry, index) => (
              <div key={index} style={{ color: entry.color, marginBottom: 4 }}>
                <span>{entry.name}: </span>
                <span style={{ fontWeight: 600 }}>
                  {entry.value}
                  {entry.name === 'Error Rate' ? '%' : entry.name.includes('Hours') ? 'h' : ''}
                </span>
              </div>
            ))}
          </div>
        </Card>
      );
    }
    return null;
  };

  const renderChart = () => {
    if (chartType === 'line') {
      return (
        <LineChart data={chartData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis dataKey="formattedDate" tick={{ fontSize: 12 }} interval="preserveStartEnd" />
          <YAxis
            yAxisId="left"
            tick={{ fontSize: 12 }}
            label={{
              value: 'Tasks / Hours',
              angle: -90,
              position: 'insideLeft',
              style: { textAnchor: 'middle' },
            }}
          />
          <YAxis
            yAxisId="right"
            orientation="right"
            tick={{ fontSize: 12 }}
            label={{
              value: 'Error Rate (%)',
              angle: 90,
              position: 'insideRight',
              style: { textAnchor: 'middle' },
            }}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend wrapperStyle={{ paddingTop: 20 }} />
          <Line
            yAxisId="left"
            type="monotone"
            dataKey="tasksCompleted"
            name="Tasks Completed"
            stroke="#52c41a"
            strokeWidth={2}
            dot={{ fill: '#52c41a', strokeWidth: 2, r: 4 }}
            activeDot={{ r: 6 }}
          />
          <Line
            yAxisId="left"
            type="monotone"
            dataKey="hoursWorked"
            name="Hours Worked"
            stroke="#1890ff"
            strokeWidth={2}
            dot={{ fill: '#1890ff', strokeWidth: 2, r: 4 }}
            activeDot={{ r: 6 }}
          />
          <Line
            yAxisId="right"
            type="monotone"
            dataKey="errorRate"
            name="Error Rate"
            stroke="#cf1322"
            strokeWidth={2}
            strokeDasharray="5 5"
            dot={{ fill: '#cf1322', strokeWidth: 2, r: 4 }}
            activeDot={{ r: 6 }}
          />
        </LineChart>
      );
    }

    if (chartType === 'bar') {
      return (
        <BarChart data={chartData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis dataKey="formattedDate" tick={{ fontSize: 12 }} interval="preserveStartEnd" />
          <YAxis
            yAxisId="left"
            tick={{ fontSize: 12 }}
            label={{
              value: 'Tasks / Hours',
              angle: -90,
              position: 'insideLeft',
              style: { textAnchor: 'middle' },
            }}
          />
          <YAxis
            yAxisId="right"
            orientation="right"
            tick={{ fontSize: 12 }}
            label={{
              value: 'Error Rate (%)',
              angle: 90,
              position: 'insideRight',
              style: { textAnchor: 'middle' },
            }}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend wrapperStyle={{ paddingTop: 20 }} />
          <Bar
            yAxisId="left"
            dataKey="tasksCompleted"
            name="Tasks Completed"
            fill="#52c41a"
            radius={[4, 4, 0, 0]}
          />
          <Bar
            yAxisId="left"
            dataKey="hoursWorked"
            name="Hours Worked"
            fill="#1890ff"
            radius={[4, 4, 0, 0]}
          />
          <Bar
            yAxisId="right"
            dataKey="errorRate"
            name="Error Rate"
            fill="#cf1322"
            radius={[4, 4, 0, 0]}
          />
        </BarChart>
      );
    }

    // Combined chart (line for tasks, area for hours, line for error rate)
    return (
      <ComposedChart data={chartData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
        <XAxis dataKey="formattedDate" tick={{ fontSize: 12 }} interval="preserveStartEnd" />
        <YAxis
          yAxisId="left"
          tick={{ fontSize: 12 }}
          label={{
            value: 'Tasks / Hours',
            angle: -90,
            position: 'insideLeft',
            style: { textAnchor: 'middle' },
          }}
        />
        <YAxis
          yAxisId="right"
          orientation="right"
          tick={{ fontSize: 12 }}
          label={{
            value: 'Error Rate (%)',
            angle: 90,
            position: 'insideRight',
            style: { textAnchor: 'middle' },
          }}
        />
        <Tooltip content={<CustomTooltip />} />
        <Legend wrapperStyle={{ paddingTop: 20 }} />
        <Area
          yAxisId="left"
          type="monotone"
          dataKey="hoursWorked"
          name="Hours Worked"
          fill="#1890ff"
          stroke="#1890ff"
          fillOpacity={0.3}
        />
        <Line
          yAxisId="left"
          type="monotone"
          dataKey="tasksCompleted"
          name="Tasks Completed"
          stroke="#52c41a"
          strokeWidth={3}
          dot={{ fill: '#52c41a', strokeWidth: 2, r: 5 }}
          activeDot={{ r: 7 }}
        />
        <Line
          yAxisId="right"
          type="monotone"
          dataKey="errorRate"
          name="Error Rate"
          stroke="#cf1322"
          strokeWidth={2}
          strokeDasharray="5 5"
          dot={{ fill: '#cf1322', strokeWidth: 2, r: 4 }}
        />
      </ComposedChart>
    );
  };

  if (isLoading) {
    return (
      <Card title="Performance Trends" className={className}>
        <Skeleton active paragraph={{ rows: 8 }} />
      </Card>
    );
  }

  if (error) {
    return (
      <Card title="Performance Trends" className={className}>
        <Alert
          message="Error loading chart data"
          description="Failed to load performance trends. Please try again later."
          type="error"
          showIcon
        />
      </Card>
    );
  }

  return (
    <Card
      title={
        <Space>
          <Title level={5} style={{ margin: 0 }}>
            Performance Trends
          </Title>
          <Text type="secondary" style={{ fontSize: 12 }}>
            ({chartData.length} days)
          </Text>
        </Space>
      }
      className={className}
      extra={
        <Space size="middle">
          <Segmented
            value={timeRange}
            onChange={(value) => setTimeRange(value as TimeRange)}
            options={[
              { label: '7 Days', value: 7 },
              { label: '30 Days', value: 30 },
              { label: '90 Days', value: 90 },
            ]}
          />
          <Radio.Group
            value={chartType}
            onChange={(e) => setChartType(e.target.value)}
            optionType="button"
            buttonStyle="solid"
            size="small"
          >
            <Radio.Button value="line">Line</Radio.Button>
            <Radio.Button value="bar">Bar</Radio.Button>
            <Radio.Button value="combined">Combined</Radio.Button>
          </Radio.Group>
        </Space>
      }
    >
      <div style={{ width: '100%', height: 400 }}>
        {chartData.length === 0 ? (
          <div
            style={{
              height: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#999',
            }}
          >
            <Text>No data available for the selected period</Text>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            {renderChart()}
          </ResponsiveContainer>
        )}
      </div>
    </Card>
  );
};

export default PerformanceChart;
