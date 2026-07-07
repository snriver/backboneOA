import { useState, useEffect, useCallback } from 'react';
import {
  Table, Button, Space, Input, Modal, Form, InputNumber,
  message, Popconfirm, Typography, Tag, Checkbox, Card, Row, Col,
} from 'antd';
import {
  PlusOutlined, EditOutlined, DeleteOutlined, ReloadOutlined,
  SafetyCertificateOutlined, SearchOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { roleService, RoleRecord } from '@/services/role.service';
import http from '@/services/request';

const { Title, Text } = Typography;

const RoleList = () => {
  const [data, setData] = useState<RoleRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [keyword, setKeyword] = useState('');

  // Role CRUD modal
  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm();

  // Permission assignment modal
  const [permVisible, setPermVisible] = useState(false);
  const [permRoleId, setPermRoleId] = useState<string | null>(null);
  const [permRoleName, setPermRoleName] = useState('');
  const [allPerms, setAllPerms] = useState<any>({ grouped: {} });
  const [selectedPerms, setSelectedPerms] = useState<string[]>([]);
  const [permLoading, setPermLoading] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await roleService.list({ keyword: keyword || undefined });
      setData(res.list);
    } catch { /* handled */ }
    finally { setLoading(false); }
  }, [keyword]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const openCreate = () => {
    setEditingId(null);
    form.resetFields();
    setModalVisible(true);
  };

  const openEdit = (record: RoleRecord) => {
    setEditingId(record.id);
    form.setFieldsValue(record);
    setModalVisible(true);
  };

  const handleSave = async () => {
    const values = await form.validateFields();
    setSaving(true);
    try {
      if (editingId) {
        await roleService.update(editingId, values);
        message.success('Role updated');
      } else {
        await roleService.create(values);
        message.success('Role created');
      }
      setModalVisible(false);
      fetchData();
    } catch { /* */ }
    finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => {
    await roleService.delete(id);
    message.success('Role deleted');
    fetchData();
  };

  // ─── Permission management ────────────────────────

  const openPermissions = async (role: RoleRecord) => {
    setPermRoleId(role.id);
    setPermRoleName(role.name);
    setPermLoading(true);
    try {
      // Load all permissions and the role's current ones
      const [permsRes, roleDetail] = await Promise.all([
        http.get('/permissions'),
        roleService.get(role.id),
      ]);
      setAllPerms(permsRes as any);
      const current = (roleDetail as RoleRecord).permissions?.map((p) => p.permission.id) || [];
      setSelectedPerms(current);
    } catch { /* */ }
    finally { setPermLoading(false); }
    setPermVisible(true);
  };

  const handleSavePerms = async () => {
    if (!permRoleId) return;
    setPermLoading(true);
    try {
      await roleService.assignPermissions(permRoleId, selectedPerms);
      message.success('Permissions updated');
      setPermVisible(false);
      fetchData();
    } catch { /* */ }
    finally { setPermLoading(false); }
  };

  const columns: ColumnsType<RoleRecord> = [
    { title: 'Name', dataIndex: 'name', width: 160, render: (v: string) => <strong>{v}</strong> },
    { title: 'Code', dataIndex: 'code', width: 140, render: (v: string) => <Tag>{v}</Tag> },
    { title: 'Description', dataIndex: 'description', width: 200, render: (v: string) => v || '-' },
    { title: 'Sort', dataIndex: 'sortOrder', width: 60 },
    {
      title: 'Users', width: 70,
      render: (_, r) => <Tag color="blue">{r._count?.users ?? 0}</Tag>,
    },
    {
      title: 'Permissions', width: 90,
      render: (_, r) => <Tag color="purple">{r._count?.permissions ?? 0}</Tag>,
    },
    {
      title: 'Actions', width: 180,
      render: (_, record) => (
        <Space>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => openEdit(record)} />
          <Button
            type="link" size="small"
            icon={<SafetyCertificateOutlined />}
            onClick={() => openPermissions(record)}
          >
            Permissions
          </Button>
          <Popconfirm title="Delete this role?" onConfirm={() => handleDelete(record.id)}>
            <Button type="link" size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  // ─── Render ───────────────────────────────────────

  return (
    <div className="page-container">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <Title level={2}>Roles & Permissions</Title>
          <Text type="secondary">Manage roles and assign granular permissions</Text>
        </div>
        <Space>
          <Button icon={<ReloadOutlined />} onClick={fetchData}>Refresh</Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>Add Role</Button>
        </Space>
      </div>

      <div style={{ marginBottom: 16 }}>
        <Input
          placeholder="Search roles…"
          prefix={<SearchOutlined />}
          allowClear
          style={{ width: 280 }}
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          onPressEnter={fetchData}
        />
      </div>

      <Table rowKey="id" columns={columns} dataSource={data} loading={loading} pagination={false} />

      {/* Role Create/Edit Modal */}
      <Modal
        title={editingId ? 'Edit Role' : 'Add Role'}
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        onOk={handleSave}
        confirmLoading={saving}
        destroyOnClose
      >
        <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
          <Form.Item name="name" label="Role Name" rules={[{ required: true }]}>
            <Input placeholder="e.g. Department Manager" />
          </Form.Item>
          <Form.Item name="code" label="Code" rules={[{ required: true }]}>
            <Input placeholder="e.g. dept_manager" />
          </Form.Item>
          <Form.Item name="description" label="Description">
            <Input placeholder="Optional description" />
          </Form.Item>
          <Form.Item name="sortOrder" label="Sort Order">
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
        </Form>
      </Modal>

      {/* Permission Assignment Modal */}
      <Modal
        title={`🔐 Permissions — ${permRoleName}`}
        open={permVisible}
        onCancel={() => setPermVisible(false)}
        onOk={handleSavePerms}
        confirmLoading={permLoading}
        width={720}
      >
        <Checkbox.Group
          value={selectedPerms}
          onChange={(vals) => setSelectedPerms(vals as string[])}
          style={{ width: '100%' }}
        >
          {Object.entries(allPerms.grouped || {}).map(([resource, perms]: [string, any]) => (
            <Card
              key={resource}
              size="small"
              title={<Text strong>{resource.toUpperCase()}</Text>}
              style={{ marginBottom: 12 }}
            >
              <Row gutter={[8, 8]}>
                {perms.map((p: any) => (
                  <Col span={12} key={p.id}>
                    <Checkbox value={p.id}>
                      <span style={{ fontSize: 13 }}>
                        {p.name} <Text type="secondary" style={{ fontSize: 11 }}>({p.code})</Text>
                      </span>
                    </Checkbox>
                  </Col>
                ))}
              </Row>
            </Card>
          ))}
        </Checkbox.Group>
      </Modal>
    </div>
  );
};

export default RoleList;
