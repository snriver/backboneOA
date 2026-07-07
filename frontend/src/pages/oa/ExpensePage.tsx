import { useState, useEffect } from 'react';
import { Card, Button, Form, Input, Select, InputNumber, Table, Tag, message, Popconfirm, Typography, Row, Col } from 'antd';
import { PlusOutlined, SendOutlined, DollarOutlined } from '@ant-design/icons';
import { expenseService } from '@/services/expense.service';
import { workflowService, ProcessDefinition } from '@/services/workflow.service';
import dayjs from 'dayjs';

const { Title, Text } = Typography;

const EXPENSE_TYPES = [
  { label: 'Travel', value: 'travel' },
  { label: 'Office Supplies', value: 'office' },
  { label: 'Entertainment', value: 'entertainment' },
  { label: 'Other', value: 'other' },
];

const ExpensePage = () => {
  const [expenses, setExpenses] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [defs, setDefs] = useState<ProcessDefinition[]>([]);
  const [form] = Form.useForm();

  useEffect(() => {
    setLoading(true);
    expenseService.list().then(setExpenses).catch(() => {}).finally(() => setLoading(false));
    workflowService.getDefs('OA').then(setDefs).catch(() => {});
  }, []);

  const onSubmit = async () => {
    const values = await form.validateFields();
    await expenseService.create(values);
    message.success('Expense submitted!');
    form.resetFields();
    const data = await expenseService.list();
    setExpenses(data);
  };

  const columns = [
    { title: 'Type', dataIndex: 'expenseType', width: 100, render: (v: string) => <Tag>{EXPENSE_TYPES.find(t => t.value === v)?.label || v}</Tag> },
    { title: 'Amount', dataIndex: 'amount', width: 120, render: (v: number) => <Text strong style={{ color: '#cf1322' }}>¥{v.toLocaleString()}</Text> },
    { title: 'Description', dataIndex: 'description', ellipsis: true, render: (v: string) => v || '-' },
    { title: 'Status', dataIndex: 'status', width: 100,
      render: (s: string) => {
        const m: Record<string, any> = { pending: { color: 'processing', label: 'Pending' }, approved: { color: 'green', label: 'Approved' }, rejected: { color: 'red', label: 'Rejected' }, cancelled: { color: 'default', label: 'Cancelled' } };
        return <Tag color={m[s]?.color || 'default'}>{m[s]?.label || s}</Tag>;
      },
    },
    { title: 'Date', dataIndex: 'createdAt', width: 150, render: (v: string) => dayjs(v).format('MM-DD HH:mm') },
    { title: '', width: 80,
      render: (_: any, r: any) => r.status === 'pending' ? (
        <Popconfirm title="Cancel?" onConfirm={async () => { await expenseService.cancel(r.id); const d = await expenseService.list(); setExpenses(d); }}>
          <Button type="link" size="small" danger>Cancel</Button>
        </Popconfirm>
      ) : null,
    },
  ];

  return (
    <div className="page-container">
      <Title level={2}>💰 Expense Reimbursement</Title>
      <Text type="secondary" style={{ display: 'block', marginBottom: 24 }}>Submit and track expense claims</Text>

      <Row gutter={24}>
        <Col xs={24} lg={8}>
          <Card title={<><PlusOutlined /> New Expense</>}>
            <Form form={form} layout="vertical">
              <Form.Item name="expenseType" label="Type" rules={[{ required: true }]}>
                <Select placeholder="Category" options={EXPENSE_TYPES} />
              </Form.Item>
              <Form.Item name="amount" label="Amount (¥)" rules={[{ required: true }]}>
                <InputNumber min={0} step={0.01} prefix="¥" style={{ width: '100%' }} placeholder="0.00" />
              </Form.Item>
              <Form.Item name="description" label="Description">
                <Input.TextArea rows={3} placeholder="Describe the expense..." />
              </Form.Item>
              <Form.Item name="definitionId" label="Approval Process">
                <Select allowClear placeholder="No workflow" options={
                  defs.filter(d => d.status === 1).map(d => ({ label: d.name, value: d.id }))
                } />
              </Form.Item>
              <Button type="primary" icon={<SendOutlined />} block onClick={onSubmit}>Submit</Button>
            </Form>
          </Card>
        </Col>

        <Col xs={24} lg={16}>
          <Card title="My Expenses">
            <Table rowKey="id" columns={columns} dataSource={expenses} loading={loading}
              pagination={{ pageSize: 10 }} size="small" />
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default ExpensePage;
