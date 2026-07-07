import { useState, useEffect } from 'react';
import { Row, Col, Card, Statistic, Typography, Table, Tag, Progress } from 'antd';
import { TeamOutlined, ClockCircleOutlined, WarningOutlined, CheckCircleOutlined, RiseOutlined } from '@ant-design/icons';
import { attendanceService } from '@/services/attendance.service';
import dayjs from 'dayjs';

const { Title, Text } = Typography;

const AttendanceDashboard = () => {
  const [stats, setStats] = useState<any>({ total: 0, present: 0, late: 0, absent: 0, rate: 0 });
  const [monthlyReport, setMonthlyReport] = useState<any[]>([]);

  useEffect(() => {
    attendanceService.getTodayStats().then(setStats).catch(() => {});
    attendanceService.getMonthlyReport().then(setMonthlyReport).catch(() => {});
  }, []);

  const statCards = [
    { title: 'Total Employees', value: stats.total, icon: <TeamOutlined style={{ fontSize: 32, color: '#1677ff' }} />, color: '#e6f4ff' },
    { title: 'Present Today', value: stats.present, icon: <CheckCircleOutlined style={{ fontSize: 32, color: '#52c41a' }} />, color: '#f6ffed' },
    { title: 'Late Today', value: stats.late, icon: <WarningOutlined style={{ fontSize: 32, color: '#faad14' }} />, color: '#fffbe6' },
    { title: 'Absent Today', value: stats.absent, icon: <ClockCircleOutlined style={{ fontSize: 32, color: '#ff4d4f' }} />, color: '#fff2f0' },
  ];

  const reportColumns = [
    { title: 'Date', dataIndex: 'date', width: 120, render: (v: string) => dayjs(v).format('MM-DD (ddd)') },
    {
      title: 'Present', dataIndex: 'present', width: 120,
      render: (v: number, r: any) => <Progress percent={stats.total > 0 ? Math.round((v / stats.total) * 100) : 0} size="small" format={() => v} />,
    },
    {
      title: 'Late', dataIndex: 'late', width: 80,
      render: (v: number) => v > 0 ? <Tag color="orange">{v}</Tag> : <Tag>0</Tag>,
    },
    {
      title: 'Absent', dataIndex: 'absent', width: 80,
      render: (v: number) => v > 0 ? <Tag color="red">{v}</Tag> : <Tag>0</Tag>,
    },
  ];

  return (
    <div className="page-container">
      <div className="page-header">
        <Title level={2}>📊 Attendance Dashboard</Title>
        <Text type="secondary">Today's overview and monthly attendance trends</Text>
      </div>

      {/* Stat cards */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        {statCards.map(s => (
          <Col xs={24} sm={12} md={6} key={s.title}>
            <Card>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Statistic title={s.title} value={s.value} />
                <div style={{ width: 56, height: 56, borderRadius: 12, background: s.color, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{s.icon}</div>
              </div>
            </Card>
          </Col>
        ))}
      </Row>

      {/* Attendance rate */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} md={8}>
          <Card title="Today's Attendance Rate">
            <div style={{ textAlign: 'center', padding: 24 }}>
              <Progress type="dashboard" percent={stats.rate} strokeColor={{ '0%': '#1677ff', '100%': '#52c41a' }} />
              <Text type="secondary">{stats.present} / {stats.total} employees checked in</Text>
            </div>
          </Card>
        </Col>
        <Col xs={24} md={16}>
          <Card title={`Monthly Report — ${dayjs().format('MMMM YYYY')}`}>
            <Table rowKey="date" columns={reportColumns} dataSource={monthlyReport} pagination={false} size="small" />
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default AttendanceDashboard;
