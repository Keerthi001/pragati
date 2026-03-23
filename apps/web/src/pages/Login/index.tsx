import React, { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Form, Input, Button, Card, Typography, Alert, Spin } from 'antd';
import { UserOutlined, LockOutlined } from '@ant-design/icons';
import { useAuth } from '../../contexts/AuthContext';

const { Title, Text } = Typography;

interface LoginFormValues {
  email: string;
  password: string;
}

export const Login: React.FC = () => {
  const { login, isAuthenticated, isLoading, error, clearError } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form] = Form.useForm();

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      const from = (location.state as { from?: { pathname: string } })?.from?.pathname || '/dashboard';
      navigate(from, { replace: true });
    }
  }, [isAuthenticated, navigate, location]);

  // Clear error when component unmounts
  useEffect(() => {
    return () => {
      clearError();
    };
  }, [clearError]);

  const handleSubmit = async (values: LoginFormValues) => {
    try {
      await login(values);
      // Successful login will trigger the useEffect above
    } catch {
      // Error is handled by AuthContext
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        padding: '20px',
      }}
    >
      <Card
        style={{
          width: '100%',
          maxWidth: 400,
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
          borderRadius: 8,
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <Title level={2} style={{ margin: 0, color: '#1890ff' }}>
            Welcome Back
          </Title>
          <Text type='secondary'>Sign in to your account</Text>
        </div>

        {error && (
          <Alert
            message={error}
            type='error'
            showIcon
            closable
            style={{ marginBottom: 24 }}
            onClose={clearError}
          />
        )}

        <Spin spinning={isLoading} tip='Signing in...'>
          <Form
            form={form}
            name='login'
            onFinish={handleSubmit}
            autoComplete='off'
            layout='vertical'
          >
            <Form.Item
              name='email'
              label='Email'
              rules={[
                { required: true, message: 'Please enter your email' },
                { type: 'email', message: 'Please enter a valid email' },
              ]}
            >
              <Input
                prefix={<UserOutlined />}
                placeholder='Enter your email'
                size='large'
                disabled={isLoading}
              />
            </Form.Item>

            <Form.Item
              name='password'
              label='Password'
              rules={[
                { required: true, message: 'Please enter your password' },
                { min: 4, message: 'Password must be at least 4 characters' },
              ]}
            >
              <Input.Password
                prefix={<LockOutlined />}
                placeholder='Enter your password'
                size='large'
                disabled={isLoading}
              />
            </Form.Item>

            <Form.Item style={{ marginBottom: 0, marginTop: 24 }}>
              <Button
                type='primary'
                htmlType='submit'
                size='large'
                block
                loading={isLoading}
              >
                Sign In
              </Button>
            </Form.Item>
          </Form>
        </Spin>

        <div style={{ marginTop: 16, textAlign: 'center' }}>
          <Text type='secondary' style={{ fontSize: 12 }}>
            Indivillage Performance Platform
          </Text>
        </div>
      </Card>
    </div>
  );
};

export default Login;
