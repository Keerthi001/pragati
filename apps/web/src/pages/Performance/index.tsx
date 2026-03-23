import React, { useState, useMemo } from 'react';
import {
  Typography,
  Card,
  Table,
  Button,
  DatePicker,
  Space,
  Row,
  Col,
  Empty,
  Spin,
  Alert,
  Tag,
} from 'antd';
import { FilePdfOutlined, FileExcelOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../lib/api';
import PerformanceChart from '../../components/dashboard/PerformanceChart';
import dayjs from 'dayjs';

const { Title } = Typography;
const { RangePicker } = DatePicker;

interface ProjectBreakdown {
  projectId: string;
  projectName: string;
  tasksCompleted: number;
  hoursWorked: number;
  errorRate: number;
  qcTasksCompleted: number;
}

export const Performance: React.FC = () => {
  const [dateRange, setDateRange] = useState<[dayjs.Dayjs, dayjs.Dayjs]>([
    dayjs().subtract(30, 'days'),
    dayjs(),
  ]);

  const {
    data: breakdownData,
    isLoading: isBreakdownLoading,
    error,
  } = useQuery({
    queryKey: [
      'performanceBreakdown',
      dateRange[0].format('YYYY-MM-DD'),
      dateRange[1].format('YYYY-MM-DD'),
    ],
    queryFn: async () => {
      const response = await apiClient.get('/performance/projects', {
        params: {
          days: dateRange[1].diff(dateRange[0], 'day'),
        },
      });
      return response.data.data.projects as ProjectBreakdown[];
    },
  });

  const projects = breakdownData || [];

  // Calculate efficiency (tasks per hour)
  const projectsWithEfficiency = useMemo(() => {
    return projects.map((project) => ({
      ...project,
      efficiency: project.hoursWorked > 0 ? project.tasksCompleted / project.hoursWorked : 0,
    }));
  }, [projects]);

  // Export to CSV
  const exportToCSV = () => {
    const headers = [
      'Project Name',
      'Tasks Completed',
      'Hours Worked',
      'Efficiency (tasks/hr)',
      'Error Rate (%)',
      'QC Tasks',
    ];
    const rows = projectsWithEfficiency.map((project) => [
      project.projectName,
      project.tasksCompleted,
      project.hoursWorked.toFixed(2),
      project.efficiency.toFixed(2),
      project.errorRate.toFixed(2),
      project.qcTasksCompleted,
    ]);

    const csvContent = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `performance_breakdown_${dayjs().format('YYYY-MM-DD')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Print to PDF
  const exportToPDF = () => {
    window.print();
  };

  const columns = [
    {
      title: 'Project Name',
      dataIndex: 'projectName',
      key: 'projectName',
      sorter: (a: ProjectBreakdown, b: ProjectBreakdown) =>
        a.projectName.localeCompare(b.projectName),
      render: (name: string) => <span style={{ fontWeight: 500 }}>{name}</span>,
    },
    {
      title: 'Tasks Completed',
      dataIndex: 'tasksCompleted',
      key: 'tasksCompleted',
      sorter: (a: ProjectBreakdown, b: ProjectBreakdown) => a.tasksCompleted - b.tasksCompleted,
      render: (tasks: number) => (
        <Tag color="green" style={{ fontSize: 14, padding: '4px 12px' }}>
          {tasks}
        </Tag>
      ),
    },
    {
      title: 'Hours Worked',
      dataIndex: 'hoursWorked',
      key: 'hoursWorked',
      sorter: (a: ProjectBreakdown, b: ProjectBreakdown) => a.hoursWorked - b.hoursWorked,
      render: (hours: number) => `${hours.toFixed(1)}h`,
    },
    {
      title: 'Efficiency',
      key: 'efficiency',
      sorter: (
        a: ProjectBreakdown & { efficiency: number },
        b: ProjectBreakdown & { efficiency: number }
      ) => a.efficiency - b.efficiency,
      render: (_: unknown, record: ProjectBreakdown & { efficiency: number }) => (
        <span
          style={{
            color:
              record.efficiency >= 5 ? '#52c41a' : record.efficiency >= 3 ? '#faad14' : '#cf1322',
          }}
        >
          {record.efficiency.toFixed(2)} tasks/hr
        </span>
      ),
    },
    {
      title: 'Error Rate',
      dataIndex: 'errorRate',
      key: 'errorRate',
      sorter: (a: ProjectBreakdown, b: ProjectBreakdown) => a.errorRate - b.errorRate,
      render: (rate: number) => (
        <span style={{ color: rate <= 2 ? '#52c41a' : rate <= 5 ? '#faad14' : '#cf1322' }}>
          {rate.toFixed(1)}%
        </span>
      ),
    },
    {
      title: 'QC Tasks',
      dataIndex: 'qcTasksCompleted',
      key: 'qcTasksCompleted',
      render: (tasks: number) => tasks || '-',
    },
  ];

  // Summary statistics
  const summary = useMemo(() => {
    const totalTasks = projects.reduce((sum, p) => sum + p.tasksCompleted, 0);
    const totalHours = projects.reduce((sum, p) => sum + p.hoursWorked, 0);
    const avgErrorRate =
      projects.length > 0 ? projects.reduce((sum, p) => sum + p.errorRate, 0) / projects.length : 0;
    const avgEfficiency = totalHours > 0 ? totalTasks / totalHours : 0;

    return {
      totalTasks,
      totalHours: Math.round(totalHours * 10) / 10,
      avgErrorRate: Math.round(avgErrorRate * 10) / 10,
      avgEfficiency: Math.round(avgEfficiency * 100) / 100,
      projectCount: projects.length,
    };
  }, [projects]);

  if (error) {
    return (
      <div>
        <Title level={2}>Performance</Title>
        <Alert message="Error loading performance data" type="error" showIcon />
      </div>
    );
  }

  return (
    <div>
      <Title level={2}>Performance Analysis</Title>

      {/* Controls */}
      <Card style={{ marginBottom: 24 }}>
        <Row gutter={[16, 16]} align="middle">
          <Col xs={24} md={12}>
            <Space>
              <span>Date Range:</span>
              <RangePicker
                value={dateRange}
                onChange={(dates) => {
                  if (dates && dates[0] && dates[1]) {
                    setDateRange([dates[0], dates[1]]);
                  }
                }}
                allowClear={false}
              />
            </Space>
          </Col>
          <Col xs={24} md={12} style={{ textAlign: 'right' }}>
            <Space>
              <Button
                icon={<FileExcelOutlined />}
                onClick={exportToCSV}
                disabled={projects.length === 0}
              >
                Export CSV
              </Button>
              <Button icon={<FilePdfOutlined />} onClick={exportToPDF}>
                Print / PDF
              </Button>
            </Space>
          </Col>
        </Row>
      </Card>

      {/* Summary Stats */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Title level={3} style={{ margin: 0, color: '#1890ff' }}>
              {summary.projectCount}
            </Title>
            <div style={{ color: '#666' }}>Active Projects</div>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Title level={3} style={{ margin: 0, color: '#52c41a' }}>
              {summary.totalTasks}
            </Title>
            <div style={{ color: '#666' }}>Total Tasks</div>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Title level={3} style={{ margin: 0, color: '#722ed1' }}>
              {summary.totalHours}h
            </Title>
            <div style={{ color: '#666' }}>Total Hours</div>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Title
              level={3}
              style={{ margin: 0, color: summary.avgErrorRate <= 2 ? '#52c41a' : '#faad14' }}
            >
              {summary.avgErrorRate}%
            </Title>
            <div style={{ color: '#666' }}>Avg Error Rate</div>
          </Card>
        </Col>
      </Row>

      {/* Performance Chart */}
      <Card style={{ marginBottom: 24 }}>
        <PerformanceChart />
      </Card>

      {/* Project Breakdown Table */}
      <Card
        title={
          <Title level={4} style={{ margin: 0 }}>
            Project Breakdown
          </Title>
        }
        extra={
          <Space>
            <span style={{ color: '#666' }}>
              Avg Efficiency: <strong>{summary.avgEfficiency} tasks/hr</strong>
            </span>
          </Space>
        }
      >
        <Spin spinning={isBreakdownLoading}>
          {projects.length === 0 && !isBreakdownLoading ? (
            <Empty description="No project data available for the selected period" />
          ) : (
            <Table
              dataSource={projectsWithEfficiency}
              columns={columns}
              rowKey="projectId"
              pagination={{
                pageSize: 10,
                showSizeChanger: true,
                showTotal: (total) => `Total ${total} projects`,
              }}
              scroll={{ x: 800 }}
            />
          )}
        </Spin>
      </Card>
    </div>
  );
};

export default Performance;
