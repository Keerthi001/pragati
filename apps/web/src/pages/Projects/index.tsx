import React, { useState, useMemo } from 'react';
import {
  Typography,
  Card,
  Row,
  Col,
  Badge,
  Tag,
  Empty,
  Input,
  Space,
  Spin,
  Alert,
  Modal,
  Descriptions,
  Divider,
  Tooltip,
} from 'antd';
import {
  ProjectOutlined,
  SearchOutlined,
  CalendarOutlined,
  TeamOutlined,
  InfoCircleOutlined,
  EnvironmentOutlined,
  UserOutlined,
  ClockCircleOutlined,
  EyeOutlined,
} from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../lib/api';
import dayjs from 'dayjs';

const { Title, Text } = Typography;
const { Search } = Input;

interface Project {
  id: string;
  projectId: string;
  name: string;
  client?: string;
  process?: string;
  validFrom?: string;
  validTo?: string;
  status: 'active' | 'inactive' | 'completed';
  role?: string;
  team?: string;
  location?: string;
  designation?: string;
  createdAt?: string;
  projectType?: string;
  allocationPercentage?: number;
}

interface ProjectsResponse {
  projects: Project[];
  count: number;
}

export const Projects: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const { data, isLoading, error, isError } = useQuery({
    queryKey: ['projects'],
    queryFn: async () => {
      console.log('[Projects] Fetching projects...');
      const response = await apiClient.get('/me/projects');
      console.log('[Projects] Response:', response.data);
      return response.data.data as ProjectsResponse;
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
    retry: 1,
  });

  const handleCardClick = (project: Project) => {
    setSelectedProject(project);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedProject(null);
  };

  const projects = data?.projects || [];

  // Filter projects based on search term
  const filteredProjects = useMemo(() => {
    if (!searchTerm.trim()) return projects;
    const term = searchTerm.toLowerCase();
    return projects.filter(
      (project) =>
        project.name.toLowerCase().includes(term) ||
        project.client?.toLowerCase().includes(term) ||
        project.process?.toLowerCase().includes(term)
    );
  }, [projects, searchTerm]);

  // Group projects by status
  const groupedProjects = useMemo(() => {
    return {
      active: filteredProjects.filter((p) => p.status === 'active'),
      inactive: filteredProjects.filter((p) => p.status !== 'active'),
    };
  }, [filteredProjects]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'success';
      case 'completed':
        return 'default';
      case 'inactive':
        return 'warning';
      default:
        return 'default';
    }
  };

  const renderProjectCard = (project: Project) => (
    <Tooltip title="Click to view project details" placement="top">
      <Card
        hoverable
        key={project.id}
        onClick={() => handleCardClick(project)}
        style={{
          marginBottom: 16,
          borderLeft: `4px solid ${project.status === 'active' ? '#52c41a' : '#d9d9d9'}`,
          cursor: 'pointer',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div style={{ display: 'flex', gap: 16, flex: 1 }}>
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: 12,
                background: project.status === 'active' ? '#f6ffed' : '#f5f5f5',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 28,
                color: project.status === 'active' ? '#52c41a' : '#999',
              }}
            >
              <ProjectOutlined />
            </div>
            <div style={{ flex: 1 }}>
              <Space direction="vertical" size="small" style={{ width: '100%' }}>
                <div
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                >
                  <Title level={5} style={{ margin: 0 }}>
                    {project.name}
                  </Title>
                  <Badge
                    status={getStatusColor(project.status) as 'success' | 'default' | 'warning'}
                    text={
                      <Tag color={project.status === 'active' ? 'green' : 'default'}>
                        {project.status.toUpperCase()}
                      </Tag>
                    }
                  />
                </div>
                {project.client && (
                  <Text type="secondary">
                    <TeamOutlined style={{ marginRight: 8 }} />
                    Client: {project.client}
                  </Text>
                )}
                {project.process && (
                  <Text type="secondary">
                    <ProjectOutlined style={{ marginRight: 8 }} />
                    Process: {project.process}
                  </Text>
                )}
                <div style={{ marginTop: 8 }}>
                  <Space size="large">
                    {project.validFrom && (
                      <Text type="secondary" style={{ fontSize: 12 }}>
                        <CalendarOutlined style={{ marginRight: 4 }} />
                        From: {dayjs(project.validFrom).format('MMM DD, YYYY')}
                      </Text>
                    )}
                    {project.validTo && (
                      <Text type="secondary" style={{ fontSize: 12 }}>
                        <CalendarOutlined style={{ marginRight: 4 }} />
                        To: {dayjs(project.validTo).format('MMM DD, YYYY')}
                      </Text>
                    )}
                  </Space>
                </div>
                {project.projectType && (
                  <Tag color="purple" style={{ marginTop: 8 }}>
                    {project.projectType}
                  </Tag>
                )}
                {project.role && (
                  <Tag color="blue" style={{ marginTop: 8 }}>
                    {project.role}
                  </Tag>
                )}
                <div style={{ marginTop: 8, textAlign: 'right' }}>
                  <EyeOutlined style={{ color: '#1890ff', fontSize: 14 }} />
                  <Text type="secondary" style={{ fontSize: 12, marginLeft: 4 }}>
                    Click for details
                  </Text>
                </div>
              </Space>
            </div>
          </div>
        </div>
      </Card>
    </Tooltip>
  );

  if (isError && error) {
    console.error('[Projects] Error loading projects:', error);
    return (
      <div>
        <Title level={2}>My Projects</Title>
        <Alert
          message="Error loading projects"
          description={error instanceof Error ? error.message : 'Unknown error occurred'}
          type="error"
          showIcon
        />
      </div>
    );
  }

  return (
    <div>
      <Title level={2}>My Projects</Title>

      {/* Search and Stats */}
      <Card style={{ marginBottom: 24 }}>
        <Space size="large" wrap style={{ width: '100%', justifyContent: 'space-between' }}>
          <Search
            placeholder="Search by project name, client, or process"
            allowClear
            enterButton={<SearchOutlined />}
            size="large"
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ width: 400 }}
          />
          <Space size="large">
            <Badge count={groupedProjects.active.length} showZero color="#52c41a" />
            <Text>Active Projects</Text>
            <Badge count={groupedProjects.inactive.length} showZero />
            <Text>Inactive Projects</Text>
          </Space>
        </Space>
      </Card>

      {/* Loading State */}
      {isLoading && (
        <Card>
          <div style={{ textAlign: 'center', padding: 50 }}>
            <Spin size="large" />
            <div style={{ marginTop: 16 }}>
              <Text type="secondary">Loading projects...</Text>
            </div>
          </div>
        </Card>
      )}

      {/* Empty State */}
      {!isLoading && projects.length === 0 && (
        <Empty
          description={
            <div>
              <div>No projects assigned</div>
              <Text type="secondary" style={{ fontSize: 12, marginTop: 8, display: 'block' }}>
                You currently don't have any active projects assigned to you.
              </Text>
            </div>
          }
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          style={{ marginTop: 50 }}
        />
      )}

      {/* Debug Info - Remove in production */}
      {!isLoading && !isError && (
        <div style={{ marginBottom: 16, padding: 8, background: '#f0f0f0', borderRadius: 4 }}>
          <Text type="secondary" style={{ fontSize: 12 }}>
            Total projects: {projects.length} | Filtered: {filteredProjects.length} | Active:{' '}
            {groupedProjects.active.length} | Inactive: {groupedProjects.inactive.length}
          </Text>
        </div>
      )}

      {/* No Results from Search */}
      {!isLoading && projects.length > 0 && filteredProjects.length === 0 && (
        <Empty
          description={
            <div>
              <div>No projects found matching "{searchTerm}"</div>
              <Text type="secondary" style={{ fontSize: 12, marginTop: 8 }}>
                Try a different search term
              </Text>
            </div>
          }
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          style={{ marginTop: 50 }}
        />
      )}

      {/* Active Projects */}
      {!isLoading && groupedProjects.active.length > 0 && (
        <div style={{ marginBottom: 32 }}>
          <Title level={4} style={{ marginBottom: 16 }}>
            Active Projects
          </Title>
          <Row gutter={[16, 0]}>
            {groupedProjects.active.map((project) => (
              <Col xs={24} lg={12} key={project.id}>
                {renderProjectCard(project)}
              </Col>
            ))}
          </Row>
        </div>
      )}

      {/* Inactive/Completed Projects */}
      {!isLoading && groupedProjects.inactive.length > 0 && (
        <div>
          <Title level={4} style={{ marginBottom: 16, color: '#999' }}>
            Past Projects
          </Title>
          <Row gutter={[16, 0]}>
            {groupedProjects.inactive.map((project) => (
              <Col xs={24} lg={12} key={project.id}>
                {renderProjectCard(project)}
              </Col>
            ))}
          </Row>
        </div>
      )}

      {/* Project Details Modal */}
      <Modal
        title={
          <Space>
            <ProjectOutlined />
            <span>Project Details</span>
          </Space>
        }
        open={isModalOpen}
        onCancel={handleCloseModal}
        footer={null}
        width={600}
      >
        {selectedProject && (
          <div>
            <div style={{ textAlign: 'center', marginBottom: 24 }}>
              <div
                style={{
                  width: 80,
                  height: 80,
                  borderRadius: 16,
                  background: selectedProject.status === 'active' ? '#f6ffed' : '#f5f5f5',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 40,
                  color: selectedProject.status === 'active' ? '#52c41a' : '#999',
                  margin: '0 auto 16px',
                }}
              >
                <ProjectOutlined />
              </div>
              <Title level={4} style={{ margin: 0 }}>
                {selectedProject.name}
              </Title>
              <Tag
                color={selectedProject.status === 'active' ? 'green' : 'default'}
                style={{ marginTop: 8 }}
              >
                {selectedProject.status.toUpperCase()}
              </Tag>
            </div>

            <Divider />

            <Descriptions column={1} bordered>
              {selectedProject.process && (
                <Descriptions.Item label="Process">{selectedProject.process}</Descriptions.Item>
              )}
              {selectedProject.client && (
                <Descriptions.Item label="Client / Company">
                  <TeamOutlined style={{ marginRight: 8 }} />
                  {selectedProject.client}
                </Descriptions.Item>
              )}
              {selectedProject.team && (
                <Descriptions.Item label="Team">
                  <UserOutlined style={{ marginRight: 8 }} />
                  {selectedProject.team}
                </Descriptions.Item>
              )}
              {selectedProject.location && (
                <Descriptions.Item label="Location">
                  <EnvironmentOutlined style={{ marginRight: 8 }} />
                  {selectedProject.location}
                </Descriptions.Item>
              )}
              {selectedProject.designation && (
                <Descriptions.Item label="Designation">
                  {selectedProject.designation}
                </Descriptions.Item>
              )}
              {selectedProject.role && (
                <Descriptions.Item label="Role">{selectedProject.role}</Descriptions.Item>
              )}
              {selectedProject.projectType && (
                <Descriptions.Item label="Project Type">
                  {selectedProject.projectType}
                </Descriptions.Item>
              )}
              {selectedProject.validFrom && (
                <Descriptions.Item label="Valid From">
                  <ClockCircleOutlined style={{ marginRight: 8 }} />
                  {dayjs(selectedProject.validFrom).format('MMM DD, YYYY')}
                </Descriptions.Item>
              )}
              {selectedProject.validTo && (
                <Descriptions.Item label="Valid To">
                  <ClockCircleOutlined style={{ marginRight: 8 }} />
                  {dayjs(selectedProject.validTo).format('MMM DD, YYYY')}
                </Descriptions.Item>
              )}
              {selectedProject.createdAt && (
                <Descriptions.Item label="Project Added">
                  {dayjs(selectedProject.createdAt).format('MMM DD, YYYY')}
                </Descriptions.Item>
              )}
            </Descriptions>

            <Divider />

            <div style={{ textAlign: 'center', color: '#999', fontSize: 12 }}>
              <InfoCircleOutlined style={{ marginRight: 4 }} />
              Click outside or press ESC to close
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default Projects;
