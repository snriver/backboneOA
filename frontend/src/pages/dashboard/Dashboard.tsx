import { useState, useEffect } from 'react';
import { Row, Col, Card, Statistic, Typography, Space, List, Skeleton } from 'antd';
import {
  TeamOutlined, AuditOutlined, ClockCircleOutlined, CheckCircleOutlined,
  RiseOutlined, BellOutlined,
} from '@ant-design/icons';
import { useAuthStore } from '@/stores/auth';
import { employeeService } from '@/services/employee.service';
import { attendanceService } from '@/services/attendance.service';
import { workflowService } from '@/services/workflow.service';
import dayjs from 'dayjs';

const { Title, Text } = Typography;

const Dashboard = () => {
  const user = useAuthStore((s) => s.user);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<any>({ employees: 0, attendance: { present: 0, total: 0, late: 0 }, pendingTasks: 0 });

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [empRes, attRes, taskCount] = await Promise.all([
          employeeService.list({ pageSize: 1 }),
          attendanceService.getTodayStats(),
          workflowService.getMyTaskCount(),
        ]);
        setStats({ employees: empRes.total, attendance: attRes, pendingTasks: taskCount });
      } catch { /* use defaults */ }
      finally { setLoading(false); }
    };
    fetchStats();
  }, []);

  if (loading) return <div className="page-container"><Skeleton active paragraph={{ rows: 6 }} /></div>;

  const name = user?.realName ? `, ${user.realName}` : '';

  return (
    <div className="page-container">
      <div className="page-header">
        <Title level={2}>Welcome back{name}! 👋</Title>
        <Text type="secondary">Here's your organization overview for today — {dayjs().format('dddd, MMMM D, YYYY')}</Text>
      </div>

      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <Card className="stat-card" bodyStyle={{ padding: 20 }}>
            <Space align="start" size={16}>
              <div style={{ width: 56, height: 56, borderRadius: 12, background: '#e6f4ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <TeamOutlined style={{ fontSize: 28, color: '#1677ff' }} />
              </div>
              <Statistic title="Total Employees" value={stats.employees} />
            </Space>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card className="stat-card" bodyStyle={{ padding: 20 }}>
            <Space align="start" size={16}>
              <div style={{ width: 56, height: 56, borderRadius: 12, background: '#f6ffed', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <CheckCircleOutlined style={{ fontSize: 28, color: '#52c41a' }} />
              </div>
              <Statistic title="Present Today" value={stats.attendance.present} suffix={<Text type="secondary" style={{ fontSize: 14 }}>/ {stats.attendance.total}</Text>} />
            </Space>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card className="stat-card" bodyStyle={{ padding: 20 }}>
            <Space align="start" size={16}>
              <div style={{ width: 56, height: 56, borderRadius: 12, background: '#fffbe6', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <BellOutlined style={{ fontSize: 28, color: '#faad14' }} />
              </div>
              <Statistic title="Pending Approvals" value={stats.pendingTasks} />
            </Space>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card className="stat-card" bodyStyle={{ padding: 20 }}>
            <Space align="start" size={16}>
              <div style={{ width: 56, height: 56, borderRadius: 12, background: '#f9f0ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <RiseOutlined style={{ fontSize: 28, color: '#722ed1' }} />
              </div>
              <Statistic title="Late Today" value={stats.attendance.late} suffix={<span style={{ fontSize: 14, color: '#faad14' }}>⏰</span>} />
            </Space>
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24} lg={14}>
          <Card title="📊 Quick Actions">
            <Row gutter={[16, 16]}>
              {[
                { title: 'Submit Leave', icon: '🏖️', path: '/oa/leaves', color: '#e6f4ff' },
                { title: 'Expense Claim', icon: '💰', path: '/oa/expenses', color: '#f6ffed' },
                { title: 'My Approvals', icon: '✅', path: '/oa/approvals', color: '#fffbe6' },
                { title: 'Check-in Today', icon: '📍', path: '/attendance/records', color: '#f9f0ff' },
                { title: 'Employee List', icon: '👥', path: '/employees', color: '#fff2f0' },
                { title: 'Org Chart', icon: '🏛️', path: '/organizations', color: '#e6fffb' },
              ].map((item) => (
                <Col xs={12} sm={8} key={item.title}>
                  <a href={item.path}>
                    <Card hoverable size="small" bodyStyle={{ padding: 16, textAlign: 'center', background: item.color, borderRadius: 8 }}>
                      <div style={{ fontSize: 28, marginBottom: 4 }}>{item.icon}</div>
                      <Text strong style={{ fontSize: 13 }}>{item.title}</Text>
                    </Card>
                  </a>
                </Col>
              ))}
            </Row>
          </Card>
        </Col>
        <Col xs={24} lg={10}>
          <Card title="🕐 System Overview" bodyStyle={{ minHeight: 240 }}>
            <List size="small" dataSource={[
              { icon: '👤', text: `Signed in as ${user?.realName || user?.username}` },
              { icon: '🕐', text: `Last login: ${user?.lastLoginAt ? dayjs(user.lastLoginAt).format('MM-DD HH:mm') : 'First login'}` },
              { icon: '🔐', text: user?.isSuperAdmin ? 'Super Admin — full access' : `Roles: ${user?.roles?.map((r: any) => r.name).join(', ') || 'None'}` },
              { icon: '📱', text: 'WeCom: Not linked (configure in settings)' },
              { icon: '🔄', text: 'SAP: Dev config ready (1 connection)' },
              { icon: '📋', text: `Attendance rate: ${stats.attendance.total > 0 ? Math.round((stats.attendance.present / stats.attendance.total) * 100) : 0}% today` },
            ]} renderItem={(item) => (
              <List.Item style={{ padding: '8px 0', borderBottom: '1px solid #f5f5f5' }}>
                <Text><span style={{ marginRight: 8 }}>{item.icon}</span> {item.text}</Text>
              </List.Item>
            )} />
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default Dashboard;
