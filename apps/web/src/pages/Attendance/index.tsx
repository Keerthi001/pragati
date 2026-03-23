import React, { useState, useMemo } from 'react';
import {
  Typography,
  Card,
  Table,
  DatePicker,
  Button,
  Space,
  Tag,
  Statistic,
  Row,
  Col,
  Empty,
  Spin,
  Alert,
} from 'antd';
import { DownloadOutlined, CalendarOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../lib/api';
import dayjs from 'dayjs';

const { Title } = Typography;
const { RangePicker } = DatePicker;

interface AttendanceRecord {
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
}

interface AttendanceResponse {
  records: AttendanceRecord[];
  count: number;
  startDate: string;
  endDate: string;
}

export const Attendance: React.FC = () => {
  // Default to current month
  const [dateRange, setDateRange] = useState<[dayjs.Dayjs, dayjs.Dayjs]>([
    dayjs().startOf('month'),
    dayjs().endOf('month'),
  ]);

  const { data, isLoading, error } = useQuery({
    queryKey: ['attendance', dateRange[0].format('YYYY-MM-DD'), dateRange[1].format('YYYY-MM-DD')],
    queryFn: async () => {
      const response = await apiClient.get('/attendance/history', {
        params: {
          start: dateRange[0].format('YYYY-MM-DD'),
          end: dateRange[1].format('YYYY-MM-DD'),
        },
      });
      return response.data.data as AttendanceResponse;
    },
  });

  const records = data?.records || [];

  // Calculate weekly summary
  const summary = useMemo(() => {
    const totalDays = records.length;
    const presentDays = records.filter((r) => r.status === 'present').length;
    const totalWorkHours = records.reduce((sum, r) => sum + r.workHours, 0);
    const totalBillableHours = records.reduce((sum, r) => sum + r.billableHours, 0);
    const totalNonBillableHours = records.reduce((sum, r) => sum + r.nonBillableHours, 0);
    const totalTasks = records.reduce((sum, r) => sum + (r.tasksCompleted || 0), 0);

    return {
      totalDays,
      presentDays,
      totalWorkHours: Math.round(totalWorkHours * 100) / 100,
      totalBillableHours: Math.round(totalBillableHours * 100) / 100,
      totalNonBillableHours: Math.round(totalNonBillableHours * 100) / 100,
      totalTasks,
      averageHours: totalDays > 0 ? Math.round((totalWorkHours / totalDays) * 100) / 100 : 0,
    };
  }, [records]);

  // Export to CSV
  const exportToCSV = () => {
    const headers = [
      'Date',
      'Day',
      'Status',
      'Login Time',
      'Logout Time',
      'Work Hours',
      'Billable Hours',
      'Non-Billable Hours',
      'Tasks Completed',
      'Error Rate',
    ];
    const rows = records.map((record) => [
      record.date,
      dayjs(record.date).format('dddd'),
      record.status,
      record.loginTime ? dayjs(record.loginTime).format('HH:mm') : '-',
      record.logoutTime ? dayjs(record.logoutTime).format('HH:mm') : '-',
      record.workHours,
      record.billableHours,
      record.nonBillableHours,
      record.tasksCompleted || 0,
      record.errorRate ? `${record.errorRate}%` : '-',
    ]);

    const csvContent = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute(
      'download',
      `attendance_${dateRange[0].format('YYYY-MM-DD')}_to_${dateRange[1].format('YYYY-MM-DD')}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Get row color based on hours worked
  const getRowClassName = (record: AttendanceRecord) => {
    if (record.workHours < 6) return 'table-row-low-hours';
    if (record.workHours >= 8) return 'table-row-good-hours';
    return '';
  };

  const getStatusTag = (status: string) => {
    const colorMap: Record<string, string> = {
      present: 'green',
      absent: 'red',
      leave: 'orange',
      'half-day': 'yellow',
      weekend: 'default',
      holiday: 'blue',
    };
    return <Tag color={colorMap[status] || 'default'}>{status.toUpperCase()}</Tag>;
  };

  const columns = [
    {
      title: 'Date',
      dataIndex: 'date',
      key: 'date',
      sorter: (a: AttendanceRecord, b: AttendanceRecord) =>
        dayjs(a.date).unix() - dayjs(b.date).unix(),
      render: (date: string) => (
        <div>
          <div style={{ fontWeight: 500 }}>{dayjs(date).format('MMM DD, YYYY')}</div>
          <div style={{ fontSize: 12, color: '#999' }}>{dayjs(date).format('dddd')}</div>
        </div>
      ),
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      filters: [
        { text: 'Present', value: 'present' },
        { text: 'Absent', value: 'absent' },
        { text: 'Leave', value: 'leave' },
        { text: 'Half Day', value: 'half-day' },
      ],
      onFilter: (value: unknown, record: AttendanceRecord) => record.status === (value as string),
      render: (status: string) => getStatusTag(status),
    },
    {
      title: 'Login - Logout',
      key: 'time',
      render: (record: AttendanceRecord) => (
        <span>
          {record.loginTime ? dayjs(record.loginTime).format('HH:mm') : '-'} -{' '}
          {record.logoutTime ? dayjs(record.logoutTime).format('HH:mm') : '-'}
        </span>
      ),
    },
    {
      title: 'Work Hours',
      dataIndex: 'workHours',
      key: 'workHours',
      sorter: (a: AttendanceRecord, b: AttendanceRecord) => a.workHours - b.workHours,
      render: (hours: number) => <span style={{ fontWeight: 600 }}>{hours.toFixed(2)}h</span>,
    },
    {
      title: 'Billable',
      dataIndex: 'billableHours',
      key: 'billableHours',
      sorter: (a: AttendanceRecord, b: AttendanceRecord) => a.billableHours - b.billableHours,
      render: (hours: number) => <span style={{ color: '#52c41a' }}>{hours.toFixed(2)}h</span>,
    },
    {
      title: 'Non-Billable',
      dataIndex: 'nonBillableHours',
      key: 'nonBillableHours',
      render: (hours: number) => <span style={{ color: '#faad14' }}>{hours.toFixed(2)}h</span>,
    },
    {
      title: 'Tasks',
      dataIndex: 'tasksCompleted',
      key: 'tasksCompleted',
      sorter: (a: AttendanceRecord, b: AttendanceRecord) =>
        (a.tasksCompleted || 0) - (b.tasksCompleted || 0),
      render: (tasks: number) => tasks || '-',
    },
  ];

  if (error) {
    return (
      <div>
        <Title level={2}>Attendance History</Title>
        <Alert message="Error loading attendance data" type="error" showIcon />
      </div>
    );
  }

  return (
    <div>
      <Title level={2}>Attendance History</Title>

      {/* Controls */}
      <Card style={{ marginBottom: 24 }}>
        <Space size="large" wrap>
          <Space>
            <CalendarOutlined style={{ color: '#1890ff' }} />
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
          <Button
            type="primary"
            icon={<DownloadOutlined />}
            onClick={exportToCSV}
            disabled={records.length === 0}
          >
            Export CSV
          </Button>
        </Space>
      </Card>

      {/* Summary Cards */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Total Days"
              value={summary.totalDays}
              suffix={`/ ${summary.presentDays} present`}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Total Hours"
              value={summary.totalWorkHours}
              precision={1}
              suffix="hrs"
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Billable Hours"
              value={summary.totalBillableHours}
              precision={1}
              suffix="hrs"
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic title="Tasks Completed" value={summary.totalTasks} />
          </Card>
        </Col>
      </Row>

      {/* Attendance Table */}
      <Card>
        <Spin spinning={isLoading}>
          {records.length === 0 && !isLoading ? (
            <Empty description="No attendance records found for the selected period" />
          ) : (
            <Table
              dataSource={records}
              columns={columns}
              rowKey="date"
              rowClassName={getRowClassName}
              pagination={{
                pageSize: 10,
                showSizeChanger: true,
                showTotal: (total) => `Total ${total} records`,
              }}
              scroll={{ x: 800 }}
            />
          )}
        </Spin>
      </Card>

      <style>{`
        .table-row-low-hours {
          background-color: #fff1f0;
        }
        .table-row-good-hours {
          background-color: #f6ffed;
        }
      `}</style>
    </div>
  );
};

export default Attendance;
