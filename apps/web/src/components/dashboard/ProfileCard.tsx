import React from 'react';
import {
  Card,
  Avatar,
  Descriptions,
  Skeleton,
  Alert,
  Button,
  Space,
  Typography,
  Tag,
  Badge,
} from 'antd';
import {
  UserOutlined,
  EditOutlined,
  MailOutlined,
  TeamOutlined,
  EnvironmentOutlined,
  IdcardOutlined,
  ReloadOutlined,
  CrownOutlined,
  ClockCircleOutlined,
  CheckCircleOutlined,
} from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../lib/api';
import { useAuth } from '../../contexts/AuthContext';

const { Title, Text } = Typography;

interface ProfileData {
  id: string;
  email: string;
  name: string;
  firstName?: string;
  lastName?: string;
  role: string;
  team?: string;
  center?: string;
  designation?: string;
  tattvaId?: string;
  employeeCode?: string;
  teamLead?: string;
  shift?: string;
  status: 'active' | 'inactive';
}

export const ProfileCard: React.FC = () => {
  const { user } = useAuth();

  const { data, isLoading, error, refetch } = useQuery<ProfileData>({
    queryKey: ['profile', user?.id],
    queryFn: async () => {
      console.log('[ProfileCard] Fetching profile data for user:', user?.id);
      const response = await apiClient.get('/me/profile');
      console.log('[ProfileCard] Profile response:', response.data);
      if (response.data.success) {
        return response.data.data.profile as ProfileData;
      }
      throw new Error('Failed to fetch profile');
    },
    staleTime: 0,
    gcTime: 0,
    refetchOnWindowFocus: true,
    refetchOnMount: true,
    enabled: !!user,
  });

  if (isLoading) {
    return (
      <Card>
        <div style={{ textAlign: 'center', padding: 24 }}>
          <Skeleton.Avatar active size={80} style={{ marginBottom: 16 }} />
          <Skeleton active paragraph={{ rows: 3 }} />
        </div>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <Alert
          message="Error loading profile"
          description="Failed to load profile data. Please try again later."
          type="error"
          showIcon
        />
      </Card>
    );
  }

  const profile = data;

  if (!profile) {
    return (
      <Card>
        <Alert
          message="Profile not found"
          description="No profile data available."
          type="warning"
          showIcon
        />
      </Card>
    );
  }

  // Format any string value - remove ObjectId wrapper if present
  const formatObjectId = (value?: string) => {
    if (!value) return 'Not Assigned';
    // Remove ObjectId(...) wrapper if present - use global flag for all occurrences
    const clean = value.toString().replace(/ObjectId\(['"]([a-f0-9]+)['"]\)/gi, '$1');
    // Truncate if too long (MongoDB ObjectIds are 24 chars)
    return clean.length > 24 ? clean.substring(0, 24) + '...' : clean;
  };

  // Format Employee ID - use employeeCode if available, otherwise use id
  const formatEmployeeId = (value?: string) => {
    if (!value || value === 'Not Assigned') return 'Not Available';
    // Remove ObjectId(...) wrapper if present - use global flag for all occurrences
    const clean = value.toString().replace(/ObjectId\(['"]([a-f0-9]+)['"]\)/gi, '$1');
    // If the result is a 24-character hex string, it's a MongoDB ObjectId
    // Show "Not Available" instead of showing the raw ObjectId
    if (/^[a-f0-9]{24}$/i.test(clean)) {
      return 'Not Available';
    }
    return clean;
  };

  // Get status color
  const getStatusColor = (status?: string) => {
    return status === 'active' ? 'success' : 'error';
  };

  // Get role color
  const getRoleColor = (role?: string) => {
    switch (role?.toLowerCase()) {
      case 'admin':
        return 'red';
      case 'manager':
        return 'blue';
      case 'team lead':
        return 'purple';
      case 'agent':
      default:
        return 'green';
    }
  };

  return (
    <Card
      title={
        <Space>
          <UserOutlined />
          <span>My Profile</span>
        </Space>
      }
      extra={
        <Space>
          <Button
            type="text"
            icon={<ReloadOutlined />}
            onClick={() => refetch()}
            loading={isLoading}
            title="Refresh profile"
          >
            Refresh
          </Button>
          <Button type="text" icon={<EditOutlined />} disabled title="Edit (Coming in Phase 2)">
            Edit
          </Button>
        </Space>
      }
      style={{ height: '100%' }}
    >
      <div style={{ textAlign: 'center', marginBottom: 24 }}>
        <Badge dot status={getStatusColor(profile.status)} offset={[-10, 70]}>
          <Avatar
            size={80}
            icon={<UserOutlined />}
            style={{
              backgroundColor: '#1890ff',
              fontSize: 32,
              marginBottom: 16,
            }}
          >
            {profile.name?.charAt(0).toUpperCase()}
          </Avatar>
        </Badge>
        <Title level={4} style={{ margin: 0 }}>
          {profile.name}
        </Title>
        <Space style={{ marginTop: 8 }} wrap>
          <Tag color={getRoleColor(profile.role)}>{profile.role?.toUpperCase() || 'AGENT'}</Tag>
          {profile.designation && profile.designation !== 'Not Assigned' && (
            <Tag color="blue">{profile.designation}</Tag>
          )}
        </Space>
        {profile.tattvaId && (
          <div style={{ marginTop: 8 }}>
            <Text type="secondary" style={{ fontSize: 12 }}>
              Tattva ID: {formatObjectId(profile.tattvaId)}
            </Text>
          </div>
        )}
      </div>

      <Descriptions column={1} size="small" layout="vertical" bordered>
        <Descriptions.Item
          label={
            <Space>
              <MailOutlined />
              Email
            </Space>
          }
        >
          <Text copyable>{profile.email || 'N/A'}</Text>
        </Descriptions.Item>

        <Descriptions.Item
          label={
            <Space>
              <TeamOutlined />
              Team
            </Space>
          }
        >
          <Badge
            status={profile.team && profile.team !== 'Not Assigned' ? 'success' : 'default'}
            text={profile.team || 'Not Assigned'}
          />
        </Descriptions.Item>

        <Descriptions.Item
          label={
            <Space>
              <EnvironmentOutlined />
              Center
            </Space>
          }
        >
          {profile.center || 'Not Assigned'}
        </Descriptions.Item>

        <Descriptions.Item
          label={
            <Space>
              <IdcardOutlined />
              Employee ID
            </Space>
          }
        >
          <Text
            code
            style={{ fontSize: 12 }}
            copyable={!!profile.employeeCode && profile.employeeCode !== 'Not Assigned'}
          >
            {formatEmployeeId(profile.employeeCode)}
          </Text>
        </Descriptions.Item>

        {profile.tattvaId && profile.tattvaId !== 'Not Assigned' && (
          <Descriptions.Item
            label={
              <Space>
                <IdcardOutlined />
                Tattva ID
              </Space>
            }
          >
            <Text copyable>{formatObjectId(profile.tattvaId)}</Text>
          </Descriptions.Item>
        )}

        {profile.designation && profile.designation !== 'Not Assigned' && (
          <Descriptions.Item
            label={
              <Space>
                <CheckCircleOutlined />
                Designation
              </Space>
            }
          >
            <Tag color="blue">{profile.designation}</Tag>
          </Descriptions.Item>
        )}

        {profile.teamLead && profile.teamLead !== 'Not Assigned' && (
          <Descriptions.Item
            label={
              <Space>
                <CrownOutlined />
                Team Leader
              </Space>
            }
          >
            {profile.teamLead}
          </Descriptions.Item>
        )}

        <Descriptions.Item
          label={
            <Space>
              <ClockCircleOutlined />
              Shift
            </Space>
          }
        >
          <Tag color="purple">{profile.shift || 'Day Shift'}</Tag>
        </Descriptions.Item>
      </Descriptions>

      <div
        style={{
          marginTop: 16,
          padding: '12px 16px',
          background: profile.status === 'active' ? '#f6ffed' : '#fff1f0',
          borderRadius: 6,
          border: `1px solid ${profile.status === 'active' ? '#b7eb8f' : '#ffa39e'}`,
        }}
      >
        <Space direction="vertical" size="small" style={{ width: '100%' }}>
          <Space>
            <Text strong style={{ color: profile.status === 'active' ? '#52c41a' : '#cf1322' }}>
              <CheckCircleOutlined style={{ marginRight: 4 }} />
              {profile.status === 'active' ? 'Active' : 'Inactive'}
            </Text>
            <Text type="secondary">|</Text>
            <Text type="secondary">
              <ClockCircleOutlined style={{ marginRight: 4 }} />
              {profile.shift || 'Day Shift'}
            </Text>
          </Space>

          {profile.teamLead && profile.teamLead !== 'Not Assigned' && (
            <Text type="secondary" style={{ fontSize: 12 }}>
              <CrownOutlined style={{ marginRight: 4 }} />
              Reporting to: {profile.teamLead}
            </Text>
          )}
        </Space>
      </div>
    </Card>
  );
};

export default ProfileCard;
