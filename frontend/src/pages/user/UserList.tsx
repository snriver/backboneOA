import { useState, useEffect, useCallback } from 'react';
import {
  Table, Button, Space, Input, Select, Tag, Modal, Form,
  message, Popconfirm, Typography, Row, Col,
} from 'antd';
import {
  PlusOutlined, SearchOutlined, ReloadOutlined, EditOutlined, DeleteOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { userService, UserRecord } from '@/services/user.service';
import dayjs from 'dayjs';

const { Title } = Typography;

const statusMap: Record<number, { color: string; label: string }> = {
  1: { color: 'green', label: 'Active' },
  0: { color: 'red', label: 'Disabled' },
  2: { color: 'orange', label: 'Locked' },
};

const UserList = () => {
  const [data, setData] = useState<UserRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState<number | undefined>();

  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm();

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await userService.list({ page, pageSize, keyword, status: statusFilter });
      setData(res.list);
      setTotal(res.total);
    } catch { /* handled */ }
    finally { setLoading(false); }
  }, [page, pageSize, keyword, statusFilter]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const openCreate = () => {
    setEditingId(null);
    form.resetFields();
    setModalVisible(true);
  };

  const openEdit = (record: UserRecord) => {
    setEditingId(record.id);
    form.setFieldsValue(record);
    setModalVisible(true);
  };

  const handleSave = async () => {
    const values = await form.validateFields();
    setSaving(true);
    try {
      if (editingId) {
        const { username, ...rest } = values;
        await userService.update(editingId, rest);
        message.success('User updated');
      } else {
        await userService.create(values);
        message.success('User created');
      }
      setModalVisible(false);
      fetchData();
    } catch { /* */ }
    finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => {
    await userService.delete(id);
    message.success('User disabled');
    fetchData();
  };

  const columns: ColumnsType<UserRecord> = [
    {
      title: 'Username', dataIndex: 'username', width: 120, fixed: 'left',
      render: (v: string) => <strong>{v}</strong>,
    },
    {
      title: 'Real Name', dataIndex: 'realName', width: 120,
      render: (v: string) => v || '-',
    },
    {
      title: 'Status', dataIndex: 'status', width: 90,
      render: (s: number) => {
        const st = statusMap[s] || { color: 'default', label: 'Unknown' };
        return <Tag color={st.color}>{st.label}</Tag>;
      },
    },
    {
      title: 'Super Admin', dataIndex: 'isSuperAdmin', width: 110,
      render: (v: boolean) => v ? <Tag color="purple">Super Admin</Tag> : <Tag>Normal</Tag>,
    },
    { title: 'Email', dataIndex: 'email', width: 180, ellipsis: true, render: (v: string) => v || '-' },
    { title: 'Phone', dataIndex: 'phone', width: 130, render: (v: string) => v || '-' },
    {
      title: 'Last Login', dataIndex: 'lastLoginAt', width: 150,
      render: (v: string) => v ? dayjs(v).format('YYYY-MM-DD HH:mm') : 'Never',
    },
    {
      title: 'Created', dataIndex: 'createdAt', width: 150,
      render: (v: string) => dayjs(v).format('YYYY-MM-DD'),
    },
    {
      title: 'Actions', width: 120, fixed: 'right',
      render: (_, record) => (
        <Space>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => openEdit(record)} />
          <Popconfirm title="Disable this user?" onConfirm={() => handleDelete(record.id)}>
            <Button type="link" size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div className="page-container">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <Title level={2}>User Management</Title>
          <Typography.Text type="secondary">{total} users · Manage system access and roles</Typography.Text>
        </div>
        <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>Add User</Button>
      </div>

      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col xs={24} sm={10} md={6}>
          <Input
            placeholder="Search username / name / email…"
            prefix={<SearchOutlined />}
            allowClear
            value={keyword}
            onChange={(e) => { setKeyword(e.target.value); setPage(1); }}
            onPressEnter={fetchData}
          />
        </Col>
        <Col xs={12} sm={5} md={3}>
          <Select
            placeholder="Status"
            allowClear
            style={{ width: '100%' }}
            value={statusFilter}
            onChange={(v) => { setStatusFilter(v); setPage(1); }}
            options={Object.entries(statusMap).map(([k, v]) => ({ label: v.label, value: Number(k) }))}
          />
        </Col>
        <Col>
          <Button icon={<ReloadOutlined />} onClick={fetchData}>Refresh</Button>
        </Col>
      </Row>

      <Table
        rowKey="id"
        columns={columns}
        dataSource={data}
        loading={loading}
        scroll={{ x: 1100 }}
        pagination={{
          current: page, pageSize, total, showSizeChanger: true,
          showTotal: (t) => `Total ${t} users`,
          onChange: (p, ps) => { setPage(p); setPageSize(ps); },
        }}
      />

      <Modal
        title={editingId ? 'Edit User' : 'Add User'}
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        onOk={handleSave}
        confirmLoading={saving}
        destroyOnClose
      >
        <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
          {!editingId && (
            <Form.Item name="username" label="Username" rules={[{ required: true, min: 3 }]}>
              <Input placeholder="Login username" />
            </Form.Item>
          )}
          {!editingId && (
            <Form.Item name="password" label="Password">
              <Input.Password placeholder="Default: SmartHub@123" />
            </Form.Item>
          )}
          <Form.Item name="realName" label="Real Name" rules={[{ required: true }]}>
            <Input placeholder="Display name" />
          </Form.Item>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="email" label="Email">
                <Input placeholder="user@company.com" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="phone" label="Phone">
                <Input placeholder="13800138000" />
              </Form.Item>
            </Col>
          </Row>
          {editingId && (
            <Form.Item name="status" label="Status">
              <Select options={Object.entries(statusMap).map(([k, v]) => ({ label: v.label, value: Number(k) }))} />
            </Form.Item>
          )}
        </Form>
      </Modal>
    </div>
  );
};

export default UserList;
