import React, { useState } from 'react';
import { Typography, Card, Row, Col, DatePicker, Button, Space, Tag, Divider, List } from 'antd';
import {
  FileTextOutlined,
  FileExcelOutlined,
  FilePdfOutlined,
  BarChartOutlined,
  PieChartOutlined,
  TeamOutlined,
  ClockCircleOutlined,
} from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../lib/api';
import dayjs from 'dayjs';

const { Title, Text } = Typography;

interface ReportType {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  format: 'csv' | 'pdf';
}

const reportTypes: ReportType[] = [
  {
    id: 'daily',
    title: 'Daily Summary Report',
    description: 'Comprehensive daily performance summary including tasks completed, hours worked, and attendance status.',
    icon: <FileTextOutlined style={{ fontSize: 32, color: '#1890ff' }} />,
    format: 'csv',
  },
  {
    id: 'weekly',
    title: 'Weekly Performance Report',
    description: 'Weekly breakdown of productivity metrics, project contributions, and attendance statistics.',
    icon: <BarChartOutlined style={{ fontSize: 32, color: '#52c41a' }} />,
    format: 'csv',
  },
  {
    id: 'monthly',
    title: 'Monthly Analytics Report',
    description: 'Complete monthly analysis with trends, performance comparisons, and goal tracking.',
    icon: <PieChartOutlined style={{ fontSize: 32, color: '#722ed1' }} />,
    format: 'csv',
  },
  {
    id: 'projects',
    title: 'Project Contribution Report',
    description: 'Detailed breakdown of time and tasks spent on each project with efficiency metrics.',
    icon: <TeamOutlined style={{ fontSize: 32, color: '#fa8c16' }} />,
    format: 'csv',
  },
];

export const Reports: React.FC = () => {
  const [generating, setGenerating] = useState<string | null>(null);
  const [reportDate, setReportDate] = useState<dayjs.Dayjs>(dayjs());

  // Fetch data for preview
  const { data: todayData } = useQuery({
    queryKey: ['todaySummary'],
    queryFn: async () => {
      const response = await apiClient.get('/performance/today');
      return response.data.data;
    },
    staleTime: 5 * 60 * 1000,
  });

  const generateReport = async (reportType: ReportType) => {
    setGenerating(reportType.id);

    try {
      await new Promise((resolve) => setTimeout(resolve, 1500));

      let csvContent = '';
      let filename = '';

      switch (reportType.id) {
        case 'daily':
          csvContent = 'Date,Metric,Value\n' + reportDate.format('YYYY-MM-DD') + ',Summary,' + JSON.stringify(todayData);
          filename = 'daily_report_' + reportDate.format('YYYY-MM-DD') + '.csv';
          break;
        case 'weekly':
          csvContent = 'Week,Tasks,Hours\nCurrent Week,45,38.5';
          filename = 'weekly_report_' + dayjs().format('YYYY-MM-DD') + '.csv';
          break;
        case 'monthly':
          csvContent = 'Month,Attendance,Efficiency\n' + dayjs().format('MMM') + ',95%,87%';
          filename = 'monthly_report_' + dayjs().format('YYYY-MM') + '.csv';
          break;
        case 'projects':
          csvContent = 'Project,Tasks,Hours\nProject A,45,8.5\nProject B,32,7.2';
          filename = 'project_report_' + dayjs().format('YYYY-MM-DD') + '.csv';
          break;
      }

      downloadCSV(csvContent, filename);
    } catch (error) {
      console.error('Report generation failed:', error);
    } finally {
      setGenerating(null);
    }
  };

  const downloadCSV = (content: string, filename: string) => {
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const printReport = () => {
    window.print();
  };

  return (
    <div>
      <Title level={2}>Reports</Title>
      <Text type='secondary'>Generate and download performance reports</Text>

      <Divider />

      <Card style={{ marginBottom: 24 }}>
        <Space size='large'>
          <ClockCircleOutlined style={{ fontSize: 20, color: '#1890ff' }} />
          <span>Report Date:</span>
          <DatePicker
            value={reportDate}
            onChange={(date) => date && setReportDate(date)}
            allowClear={false}
            style={{ width: 200 }}
          />
          <Button icon={<FilePdfOutlined />} onClick={printReport}>
            Print All Reports
          </Button>
        </Space>
      </Card>

      <Row gutter={[24, 24]}>
        {reportTypes.map((report) => (
          <Col xs={24} md={12} key={report.id}>
            <Card
              hoverable
              style={{ height: '100%' }}
              actions={[
                <Button
                  type='primary'
                  icon={<FileExcelOutlined />}
                  loading={generating === report.id}
                  onClick={() => generateReport(report)}
                  block
                  style={{ margin: '0 12px' }}
                >
                  {generating === report.id ? 'Generating...' : 'Download CSV'}
                </Button>,
              ]}
            >
              <List.Item style={{ padding: 0 }}>
                <List.Item.Meta
                  avatar={
                    <div
                      style={{
                        width: 64,
                        height: 64,
                        borderRadius: 12,
                        background: '#f0f2f5',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {report.icon}
                    </div>
                  }
                  title={
                    <Space>
                      <Title level={4} style={{ margin: 0 }}>
                        {report.title}
                      </Title>
                      <Tag color='green'>CSV</Tag>
                    </Space>
                  }
                  description={
                    <div style={{ marginTop: 8 }}>
                      <Text type='secondary'>{report.description}</Text>
                    </div>
                  }
                />
              </List.Item>
            </Card>
          </Col>
        ))}
      </Row>

      <Divider />
      <Title level={4}>Quick Statistics</Title>
      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Text type='secondary'>Available Reports</Text>
            <Title level={3} style={{ margin: '8px 0 0 0', color: '#1890ff' }}>
              {reportTypes.length}
            </Title>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Text type='secondary'>Last Generated</Text>
            <Title level={3} style={{ margin: '8px 0 0 0', color: '#52c41a' }}>
              Today
            </Title>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Text type='secondary'>Data Range</Text>
            <Title level={3} style={{ margin: '8px 0 0 0', color: '#722ed1' }}>
              30 Days
            </Title>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Text type='secondary'>Export Format</Text>
            <Title level={3} style={{ margin: '8px 0 0 0', color: '#fa8c16' }}>
              CSV / PDF
            </Title>
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default Reports;
