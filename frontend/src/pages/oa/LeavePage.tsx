import { useState, useEffect } from 'react';
import {
  Card, Button, Form, Input, Select, DatePicker, InputNumber, Table, Tag,
  message, Popconfirm, Typography, Row, Col, Space, Tabs,
} from 'antd';
import { PlusOutlined, SendOutlined } from '@ant-design/icons';
import { leaveService } from '@/services/leave.service';
import { workflowService, ProcessDefinition } from '@/services/workflow.service';
import dayjs from 'dayjs';

const { Title, Text } = Typography;

const LEAVE_TYPES = [
  { label: 'Annual Leave', value: 'annual' },
  { label: 'Sick Leave', value: 'sick' },
  { label: 'Personal Leave', value: 'personal' },
  { label: 'Marriage Leave', value: 'marriage' },
  { label: 'Maternity/Paternity', value: 'maternity' },
];

const LeavePage = () => {
  const [leaves, setLeaves] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [defs, setDefs] = useState<ProcessDefinition[]>([]);
  const [form] = Form.useForm();

  const fetchLeaves = async () => {
    setLoading(true);
    try { setLeaves(await leaveService.list()); } catch { /* */ }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchLeaves(); workflowService.getDefs('OA').then(setDefs).catch(() => {}); }, []);

  const onSubmit = async () => {
    const values = await form.validateFields();
    const startDate = values.dateRange[0].toISOString();
    const endDate = values.dateRange[1].toISOString();
    const days = values.dateRange[1].diff(values.dateRange[0], 'day') + 1;
    await leaveService.create({
      leaveType: values.leaveType,
      startDate, endDate, days,
      reason: values.reason,
      definitionId: values.definitionId,
    });
    message.success('Leave request submitted!');
    form.resetFields();
    fetchLeaves();
  };

  const leaveColumns = [
    { title: 'Type', dataIndex: 'leaveType', width: 110, render: (v: string) => <Tag>{LEAVE_TYPES.find(t => t.value === v)?.label || v}</Tag> },
    { title: 'Dates', width: 200, render: (_: any, r: any) => `${dayjs(r.startDate).format('MM-DD')} → ${dayjs(r.endDate).format('MM-DD')} (${r.days}d)` },
    { title: 'Reason', dataIndex: 'reason', ellipsis: true, render: (v: string) => v || '-' },
    {
      title: 'Status', dataIndex: 'status', width: 100,
      render: (s: string) => {
        const m: Record<string, any> = { pending: { color: 'processing', label: 'Pending' }, approved: { color: 'green', label: 'Approved' }, rejected: { color: 'red', label: 'Rejected' }, cancelled: { color: 'default', label: 'Cancelled' } };
        const st = m[s] || { color: 'default', label: s };
        return <Tag color={st.color}>{st.label}</Tag>;
      },
    },
    {
      title: 'Created', dataIndex: 'createdAt', width: 150,
      render: (v: string) => dayjs(v).format('MM-DD HH:mm'),
    },
    {
      title: 'Action', width: 100,
      render: (_: any, r: any) => r.status === 'pending' ? (
        <Popconfirm title="Cancel?" onConfirm={async () => { await leaveService.cancel(r.id); fetchLeaves(); }}>
          <Button type="link" size="small" danger>Cancel</Button>
        </Popconfirm>
      ) : null,
    },
  ];

  return (
    <div className="page-container">
      <Title level={2}>🏖️ Leave Request</Title>
      <Text type="secondary" style={{ display: 'block', marginBottom: 24 }}>Submit and track leave applications</Text>

      <Row gutter={24}>
        <Col xs={24} lg={8}>
          <Card title={<><PlusOutlined /> New Request</>} bodyStyle={{ padding: 20 }}>
            <Form form={form} layout="vertical" size="middle">
              <Form.Item name="leaveType" label="Leave Type" rules={[{ required: true }]}>
                <Select placeholder="Select type" options={LEAVE_TYPES} />
              </Form.Item>
              <Form.Item name="dateRange" label="Date Range" rules={[{ required: true }]}>
                <DatePicker.RangePicker style={{ width: '100%' }} />
              </Form.Item>
              <Form.Item name="reason" label="Reason">
                <Input.TextArea rows={3} placeholder="Brief reason for leave..." />
              </Form.Item>
              <Form.Item name="definitionId" label="Approval Process">
                <Select allowClear placeholder="Auto (no workflow)" options={
                  defs.filter(d => d.status === 1).map(d => ({ label: d.name, value: d.id }))
                } />
              </Form.Item>
              <Button type="primary" icon={<SendOutlined />} block onClick={onSubmit}>
                Submit Request
              </Button>
            </Form>
          </Card>
        </Col>

        <Col xs={24} lg={16}>
          <Card title="My Leave History" bodyStyle={{ padding: 12 }}>
            <Table rowKey="id" columns={leaveColumns} dataSource={leaves} loading={loading}
              pagination={{ pageSize: 10 }} size="small" />
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default LeavePage;
