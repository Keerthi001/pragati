import React, { useState } from 'react';
import { Layout, Menu, Avatar, Badge, Dropdown, Space, Typography, Button, theme } from 'antd';
import {
  DashboardOutlined,
  ProjectOutlined,
  CalendarOutlined,
  LineChartOutlined,
  FileTextOutlined,
  BellOutlined,
  UserOutlined,
  LogoutOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  DownOutlined,
} from '@ant-design/icons';
import { useNavigate, useLocation, Outlet } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

const { Header, Sider, Content, Footer } = Layout;
const { Title, Text } = Typography;

interface MenuItem {
  key: string;
  icon: React.ReactNode;
  label: string;
  path: string;
}

const menuItems: MenuItem[] = [
  { key: 'dashboard', icon: <DashboardOutlined />, label: 'Dashboard', path: '/dashboard' },
  { key: 'projects', icon: <ProjectOutlined />, label: 'Projects', path: '/projects' },
  { key: 'attendance', icon: <CalendarOutlined />, label: 'Attendance', path: '/attendance' },
  { key: 'performance', icon: <LineChartOutlined />, label: 'Performance', path: '/performance' },
  { key: 'reports', icon: <FileTextOutlined />, label: 'Reports', path: '/reports' },
];

export const DashboardLayout: React.FC = () => {
  const [collapsed, setCollapsed] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { token } = theme.useToken();

  // Determine active menu key from current path
  const getActiveKey = () => {
    const path = location.pathname;
    const item = menuItems.find((item) => path.startsWith(item.path));
    return item?.key || 'dashboard';
  };

  const handleMenuClick = (key: string) => {
    const item = menuItems.find((i) => i.key === key);
    if (item) {
      navigate(item.path);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const userMenuItems = [
    {
      key: 'profile',
      icon: <UserOutlined />,
      label: 'Profile',
      onClick: () => navigate('/dashboard'),
    },
    {
      key: 'settings',
      icon: <DashboardOutlined />,
      label: 'Settings',
      onClick: () => navigate('/dashboard'),
    },
    {
      type: 'divider' as const,
    },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: 'Logout',
      onClick: handleLogout,
    },
  ];

  return (
    <Layout style={{ minHeight: '100vh' }}>
      {/* Sidebar */}
      <Sider
        trigger={null}
        collapsible
        collapsed={collapsed}
        breakpoint="lg"
        collapsedWidth={80}
        onBreakpoint={(broken) => setCollapsed(broken)}
        style={{
          background: token.colorBgContainer,
          boxShadow: '2px 0 8px rgba(0,0,0,0.1)',
          zIndex: 10,
        }}
      >
        {/* Logo */}
        <div
          style={{
            height: 64,
            display: 'flex',
            alignItems: 'center',
            justifyContent: collapsed ? 'center' : 'flex-start',
            padding: collapsed ? 0 : '0 24px',
            borderBottom: '1px solid ' + token.colorBorder,
          }}
        >
          {collapsed ? (
            <DashboardOutlined style={{ fontSize: 28, color: token.colorPrimary }} />
          ) : (
            <Space>
              <DashboardOutlined style={{ fontSize: 28, color: token.colorPrimary }} />
              <Title level={5} style={{ margin: 0, color: token.colorPrimary }}>
                Indivillage
              </Title>
            </Space>
          )}
        </div>

        {/* Navigation Menu */}
        <Menu
          mode="inline"
          selectedKeys={[getActiveKey()]}
          style={{ borderRight: 0, marginTop: 16 }}
          items={menuItems.map((item) => ({
            key: item.key,
            icon: item.icon,
            label: item.label,
            onClick: () => handleMenuClick(item.key),
          }))}
        />
      </Sider>

      <Layout>
        {/* Header */}
        <Header
          style={{
            padding: '0 24px',
            background: token.colorBgContainer,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
            zIndex: 9,
          }}
        >
          <Space>
            <Button
              type="text"
              icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
              onClick={() => setCollapsed(!collapsed)}
              style={{ fontSize: 16 }}
            />
            <Title level={4} style={{ margin: 0 }}>
              {menuItems.find((i) => i.key === getActiveKey())?.label || 'Dashboard'}
            </Title>
          </Space>

          <Space size={24}>
            {/* Notifications */}
            <Badge count={5} size="small">
              <Button type="text" icon={<BellOutlined style={{ fontSize: 20 }} />} />
            </Badge>

            {/* User Dropdown */}
            <Dropdown menu={{ items: userMenuItems }} placement="bottomRight">
              <Space style={{ cursor: 'pointer' }}>
                <Avatar
                  size="large"
                  icon={<UserOutlined />}
                  style={{ backgroundColor: token.colorPrimary }}
                >
                  {user?.name?.charAt(0).toUpperCase()}
                </Avatar>
                {!collapsed && (
                  <>
                    <div style={{ textAlign: 'left', lineHeight: 1.2 }}>
                      <Text strong style={{ display: 'block' }}>
                        {user?.name || 'User'}
                      </Text>
                      <Text type="secondary" style={{ fontSize: 12 }}>
                        {user?.role || 'Agent'}
                      </Text>
                    </div>
                    <DownOutlined style={{ fontSize: 12 }} />
                  </>
                )}
              </Space>
            </Dropdown>
          </Space>
        </Header>

        {/* Main Content */}
        <Content
          style={{
            margin: 24,
            padding: 24,
            background: token.colorBgContainer,
            borderRadius: token.borderRadiusLG,
            minHeight: 280,
            overflow: 'auto',
          }}
        >
          <Outlet />
        </Content>

        {/* Footer */}
        <Footer
          style={{
            textAlign: 'center',
            padding: '16px 24px',
            background: token.colorBgContainer,
            borderTop: '1px solid ' + token.colorBorder,
          }}
        >
          <Text type="secondary">
            Indivillage Performance Platform ©{new Date().getFullYear()} - Agent Dashboard
          </Text>
        </Footer>
      </Layout>
    </Layout>
  );
};

export default DashboardLayout;
