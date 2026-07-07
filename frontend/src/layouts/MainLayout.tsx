import { useState } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { Layout, Menu, Button, Dropdown, Avatar, Space, Typography, theme } from 'antd';
import {
  DashboardOutlined,
  CheckCircleOutlined,
  TeamOutlined,
  SafetyCertificateOutlined,
  ApartmentOutlined,
  IdcardOutlined,
  ClockCircleOutlined,
  AuditOutlined,
  SettingOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  LogoutOutlined,
  LinkOutlined,
  ApiOutlined,
  UserOutlined,
  KeyOutlined,
} from '@ant-design/icons';
import { useAuthStore } from '@/stores/auth';
import { authService } from '@/services/auth.service';

const { Header, Sider, Content } = Layout;
const { Text } = Typography;

const menuItems = [
  {
    key: '/dashboard',
    icon: <DashboardOutlined />,
    label: 'Dashboard',
  },
  {
    key: 'hr',
    icon: <IdcardOutlined />,
    label: 'HR Management',
    children: [
      { key: '/employees', icon: <TeamOutlined />, label: 'Employees' },
      { key: '/organizations', icon: <ApartmentOutlined />, label: 'Organizations' },
      { key: '/positions', icon: <IdcardOutlined />, label: 'Positions' },
    ],
  },
  {
    key: 'oa',
    icon: <AuditOutlined />,
    label: 'OA Center',
    children: [
      { key: '/oa/leaves', icon: <ClockCircleOutlined />, label: 'Leave Requests' },
      { key: '/oa/expenses', icon: <AuditOutlined />, label: 'Expense Claims' },
      { key: '/oa/approvals', icon: <CheckCircleOutlined />, label: 'My Approvals' },
      { key: '/workflow/designer', icon: <ApartmentOutlined />, label: 'Process Designer' },
    ],
  },
  {
    key: 'attendance',
    icon: <ClockCircleOutlined />,
    label: 'Attendance',
    children: [
      { key: '/attendance/dashboard', icon: <DashboardOutlined />, label: 'Dashboard' },
      { key: '/attendance/records', icon: <AuditOutlined />, label: 'Records' },
      { key: '/attendance/shifts', icon: <ClockCircleOutlined />, label: 'Shifts & Schedule' },
    ],
  },
  {
    key: 'integration',
    icon: <LinkOutlined />,
    label: 'Integration',
    children: [
      { key: '/integration', icon: <ApiOutlined />, label: 'SAP Integration' },
    ],
  },
  {
    key: 'system',
    icon: <SettingOutlined />,
    label: 'System',
    children: [
      { key: '/users', icon: <TeamOutlined />, label: 'Users' },
      { key: '/roles', icon: <SafetyCertificateOutlined />, label: 'Roles & Permissions' },
    ],
  },
];

interface MainLayoutProps {
  children?: React.ReactNode;
}

const MainLayout: React.FC<MainLayoutProps> = ({ children }) => {
  const [collapsed, setCollapsed] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuthStore();
  const { token: themeToken } = theme.useToken();

  const handleMenuClick = ({ key }: { key: string }) => {
    navigate(key);
  };

  const handleLogout = async () => {
    const { refreshToken } = useAuthStore.getState();
    try {
      await authService.logout(refreshToken ?? undefined);
    } catch {
      // Continue logout even if API call fails
    } finally {
      logout();
      navigate('/login', { replace: true });
    }
  };

  const userMenuItems = [
    {
      key: 'profile',
      icon: <UserOutlined />,
      label: 'Profile',
      disabled: true,
    },
    {
      key: 'change-password',
      icon: <KeyOutlined />,
      label: 'Change Password',
      disabled: true,
    },
    { type: 'divider' as const },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: 'Logout',
      danger: true,
    },
  ];

  const handleUserMenuClick = ({ key }: { key: string }) => {
    if (key === 'logout') {
      handleLogout();
    }
  };

  const selectedKey = location.pathname;
  const openKeys = menuItems
    .filter((item) => 'children' in item)
    .map((item) => item.key);

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider
        trigger={null}
        collapsible
        collapsed={collapsed}
        width={240}
        style={{
          boxShadow: '2px 0 8px rgba(0,0,0,0.06)',
          zIndex: 10,
        }}
      >
        <div
          style={{
            height: 56,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '0 16px',
            borderBottom: '1px solid rgba(255,255,255,0.08)',
          }}
        >
          {collapsed ? (
            <Text strong style={{ color: '#fff', fontSize: 20 }}>S</Text>
          ) : (
            <Text strong style={{ color: '#fff', fontSize: 16, whiteSpace: 'nowrap' }}>
              SmartHub OAHR
            </Text>
          )}
        </div>

        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[selectedKey]}
          defaultOpenKeys={openKeys}
          items={menuItems}
          onClick={handleMenuClick}
          style={{ borderRight: 0 }}
        />
      </Sider>

      <Layout>
        <Header
          style={{
            padding: '0 24px',
            background: themeToken.colorBgContainer,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
            zIndex: 9,
          }}
        >
          <Button
            type="text"
            icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
            onClick={() => setCollapsed(!collapsed)}
            style={{ fontSize: 16, width: 40, height: 40 }}
          />

          <Space>
            <Dropdown
              menu={{ items: userMenuItems, onClick: handleUserMenuClick }}
              trigger={['click']}
            >
              <Space style={{ cursor: 'pointer' }}>
                <Avatar
                  size="small"
                  icon={<UserOutlined />}
                  src={user?.avatar}
                  style={{ backgroundColor: themeToken.colorPrimary }}
                />
                <Text>{user?.realName || user?.username || 'User'}</Text>
              </Space>
            </Dropdown>
          </Space>
        </Header>

        <Content
          style={{
            margin: 0,
            padding: 24,
            background: '#f5f5f5',
            overflow: 'auto',
          }}
        >
          {children || <Outlet />}
        </Content>
      </Layout>
    </Layout>
  );
};

export default MainLayout;
