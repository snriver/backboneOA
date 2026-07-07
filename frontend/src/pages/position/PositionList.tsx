import { useState, useEffect, useCallback } from 'react';
import {
  Table, Button, Space, Input, Modal, Form, InputNumber,
  message, Popconfirm, Typography, Tag,
} from 'antd';
import {
  PlusOutlined, EditOutlined, DeleteOutlined, ReloadOutlined, SearchOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { positionService, PositionRecord } from '@/services/position.service';

const { Title } = Typography;

const PositionList = () => {
  const [data, setData] = useState<PositionRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [keyword, setKeyword] = useState('');

  // Modal
  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm();

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await positionService.list(keyword || undefined);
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

  const openEdit = (record: PositionRecord) => {
    setEditingId(record.id);
    form.setFieldsValue(record);
    setModalVisible(true);
  };

  const handleSave = async () => {
    const values = await form.validateFields();
    setSaving(true);
    try {
      if (editingId) {
        await positionService.update(editingId, values);
        message.success('Position updated');
      } else {
        await positionService.create(values);
        message.success('Position created');
      }
      setModalVisible(false);
      fetchData();
    } catch { /* */ }
    finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => {
    await positionService.delete(id);
    message.success('Position deleted');
    fetchData();
  };

  const columns: ColumnsType<PositionRecord> = [
    { title: 'Name', dataIndex: 'name', width: 200, render: (v: string) => <strong>{v}</strong> },
    { title: 'Code', dataIndex: 'code', width: 150, render: (v: string) => v ? <Tag>{v}</Tag> : '-' },
    { title: 'Sort Order', dataIndex: 'sortOrder', width: 100 },
    {
      title: 'Status', dataIndex: 'status', width: 100,
      render: (s: number) => <Tag color={s === 1 ? 'green' : 'default'}>{s === 1 ? 'Active' : 'Disabled'}</Tag>,
    },
    {
      title: 'Employees', width: 100,
      render: (_, r) => <Tag color="blue">{r._count?.employees ?? 0}</Tag>,
    },
    {
      title: 'Actions', width: 120,
      render: (_, record) => (
        <Space>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => openEdit(record)} />
          <Popconfirm title="Delete this position?" onConfirm={() => handleDelete(record.id)}>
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
          <Title level={2}>Position Management</Title>
          <Typography.Text type="secondary">Define job positions and titles across the organization</Typography.Text>
        </div>
        <Space>
          <Button icon={<ReloadOutlined />} onClick={fetchData}>Refresh</Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>Add Position</Button>
        </Space>
      </div>

      <div style={{ marginBottom: 16 }}>
        <Input
          placeholder="Search positions…"
          prefix={<SearchOutlined />}
          allowClear
          style={{ width: 280 }}
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          onPressEnter={fetchData}
        />
      </div>

      <Table rowKey="id" columns={columns} dataSource={data} loading={loading} pagination={false} />

      <Modal
        title={editingId ? 'Edit Position' : 'Add Position'}
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        onOk={handleSave}
        confirmLoading={saving}
        destroyOnClose
      >
        <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
          <Form.Item name="name" label="Position Name" rules={[{ required: true }]}>
            <Input placeholder="e.g. Senior Software Engineer" />
          </Form.Item>
          <Form.Item name="code" label="Position Code">
            <Input placeholder="e.g. SEN_SWE (optional)" />
          </Form.Item>
          <Form.Item name="sortOrder" label="Sort Order">
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
          {editingId && (
            <Form.Item name="status" label="Status">
              <InputNumber min={0} max={1} style={{ width: '100%' }} />
            </Form.Item>
          )}
        </Form>
      </Modal>
    </div>
  );
};

export default PositionList;
