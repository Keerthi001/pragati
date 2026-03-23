import React from 'react';
import { Typography, Row, Col } from 'antd';
import { useAuth } from '../../contexts/AuthContext';
import TodaySummary from '../../components/dashboard/TodaySummary';
import PerformanceChart from '../../components/dashboard/PerformanceChart';
import ProfileCard from '../../components/dashboard/ProfileCard';

const { Title } = Typography;

export const Dashboard: React.FC = () => {
  const { user } = useAuth();

  return (
    <div>
      <Title level={2} style={{ marginBottom: 24 }}>
        Welcome, {user?.name || 'Agent'}
      </Title>

      <TodaySummary />

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={16}>
          <PerformanceChart />
        </Col>
        <Col xs={24} lg={8}>
          <ProfileCard />
        </Col>
      </Row>
    </div>
  );
};

export default Dashboard;
