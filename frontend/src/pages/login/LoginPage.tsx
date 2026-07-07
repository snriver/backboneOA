import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Form, Input, Button, Card, Checkbox, Typography } from 'antd';
import { UserOutlined, LockOutlined } from '@ant-design/icons';
import { authService } from '@/services/auth.service';
import { useAuthStore } from '@/stores/auth';

const { Title, Text } = Typography;

interface LoginFormValues {
  username: string;
  password: string;
  remember: boolean;
}

const LoginPage = () => {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const navigate = useNavigate();
  const login = useAuthStore((s) => s.login);

  const onFinish = async (values: LoginFormValues) => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await authService.login({
        username: values.username,
        password: values.password,
      });

      if (!res?.accessToken) {
        setErrorMsg('Login failed: Invalid server response');
        return;
      }

      login(res.accessToken, res.refreshToken, res.user);
      navigate('/dashboard', { replace: true });
    } catch (error: any) {
      const msg = error?.apiMessage || error?.response?.data?.message || error?.message || 'Login failed, please try again';
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <Card bordered={false} style={{ borderRadius: 12 }}>
          <div className="login-logo">
            <Title level={1} style={{ marginBottom: 4, fontSize: 32 }}>
              🏢 SmartHub
            </Title>
            <Text type="secondary" style={{ fontSize: 16 }}>
              Enterprise OA + HR Management System
            </Text>
          </div>

          <Form
            name="login"
            size="large"
            initialValues={{ remember: true }}
            onFinish={onFinish}
            autoComplete="off"
          >
            <Form.Item
              name="username"
              rules={[{ required: true, message: 'Please enter your username' }]}
            >
              <Input
                prefix={<UserOutlined style={{ color: 'rgba(0,0,0,0.25)' }} />}
                placeholder="Username / Email"
                autoFocus
              />
            </Form.Item>

            <Form.Item
              name="password"
              rules={[{ required: true, message: 'Please enter your password' }]}
            >
              <Input.Password
                prefix={<LockOutlined style={{ color: 'rgba(0,0,0,0.25)' }} />}
                placeholder="Password"
              />
            </Form.Item>

            {errorMsg && (
              <div style={{
                color: '#ff4d4f', background: '#fff2f0', border: '1px solid #ffccc7',
                borderRadius: 6, padding: '8px 12px', marginBottom: 16, fontSize: 13,
              }}>
                {errorMsg}
              </div>
            )}

            <Form.Item>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Form.Item name="remember" valuePropName="checked" noStyle>
                  <Checkbox>Remember me</Checkbox>
                </Form.Item>
                <a href="#" style={{ fontSize: 14 }}>Forgot password?</a>
              </div>
            </Form.Item>

            <Form.Item>
              <Button type="primary" htmlType="submit" loading={loading} block>
                Sign In
              </Button>
            </Form.Item>
          </Form>

          <div style={{ textAlign: 'center', marginTop: 16 }}>
            <Text type="secondary" style={{ fontSize: 12 }}>
              🔒 Secure enterprise login · v1.0.0
            </Text>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default LoginPage;
