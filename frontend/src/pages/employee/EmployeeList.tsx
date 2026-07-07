import { useState, useEffect, useCallback } from 'react';
import {
  Table, Button, Space, Input, Select, Tag, Modal, Form,
  message, Popconfirm, Typography, Row, Col, DatePicker, Tooltip,
} from 'antd';
import {
  PlusOutlined, SearchOutlined, ReloadOutlined,
  EditOutlined, DeleteOutlined, ExportOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { employeeService, EmployeeRecord } from '@/services/employee.service';
import { orgService } from '@/services/org.service';
import { positionService } from '@/services/position.service';
import dayjs from 'dayjs';

const { Title } = Typography;

const statusMap: Record<number, { color: string; label: string }> = {
  1: { color: 'green', label: 'Active' },
  2: { color: 'gold', label: 'Probation' },
  3: { color: 'red', label: 'Resigned' },
  4: { color: 'default', label: 'Suspended' },
};

const genderMap: Record<number, string> = { 0: 'Female', 1: 'Male' };

const EmployeeList = () => {
  const [data, setData] = useState<EmployeeRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState<number | undefined>();
  const [orgFilter, setOrgFilter] = useState<string | undefined>();

  // Create / Edit modal
  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm();

  // Options
  const [orgs, setOrgs] = useState<any[]>([]);
  const [positions, setPositions] = useState<any[]>([]);

  // ─── Fetch ────────────────────────────────────────

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await employeeService.list({
        page, pageSize, keyword, status: statusFilter, orgId: orgFilter,
      });
      setData(res.list);
      setTotal(res.total);
    } catch { /* handled by interceptor */ }
    finally { setLoading(false); }
  }, [page, pageSize, keyword, statusFilter, orgFilter]);

  useEffect(() => { fetchData(); }, [fetchData]);

  // Load org & position dropdowns
  useEffect(() => {
    orgService.tree().then(setOrgs).catch(() => {});
    positionService.active().then(setPositions).catch(() => {});
  }, []);

  // ─── Modal handlers ───────────────────────────────

  const openCreate = () => {
    setEditingId(null);
    form.resetFields();
    form.setFieldsValue({ status: 1 });
    setModalVisible(true);
  };

  const openEdit = async (record: EmployeeRecord) => {
    setEditingId(record.id);
    form.setFieldsValue({
      ...record,
      birthday: record.birthday ? dayjs(record.birthday) : null,
      hireDate: record.hireDate ? dayjs(record.hireDate) : null,
    });
    setModalVisible(true);
  };

  const handleSave = async () => {
    const values = await form.validateFields();
    setSaving(true);
    try {
      const payload = {
        ...values,
        birthday: values.birthday?.toISOString(),
        hireDate: values.hireDate?.toISOString(),
        gender: values.gender ?? undefined,
      };

      if (editingId) {
        await employeeService.update(editingId, payload);
        message.success('Employee updated');
      } else {
        await employeeService.create(payload);
        message.success('Employee created');
      }
      setModalVisible(false);
      fetchData();
    } catch { /* validation or API error */ }
    finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => {
    await employeeService.delete(id);
    message.success('Employee deactivated');
    fetchData();
  };

  // ─── Table columns ────────────────────────────────

  const columns: ColumnsType<EmployeeRecord> = [
    {
      title: '#', dataIndex: 'employeeNo', width: 100, fixed: 'left',
      render: (no: string) => <Tag>{no}</Tag>,
    },
    {
      title: 'Name', dataIndex: 'realName', width: 120, fixed: 'left',
      render: (name: string, r) => (
        <Space>
          <span style={{ fontWeight: 500 }}>{name}</span>
          {r.gender !== undefined && (
            <span style={{ fontSize: 12, color: '#8c8c8c' }}>{genderMap[r.gender]}</span>
          )}
        </Space>
      ),
    },
    {
      title: 'Status', dataIndex: 'status', width: 100,
      render: (s: number) => {
        const st = statusMap[s] || { color: 'default', label: 'Unknown' };
        return <Tag color={st.color}>{st.label}</Tag>;
      },
    },
    {
      title: 'Organization', width: 150,
      render: (_, r) => r.organization?.name || '-',
    },
    {
      title: 'Position', width: 130,
      render: (_, r) => r.position?.name || '-',
    },
    {
      title: 'Phone', dataIndex: 'phone', width: 130,
      render: (v: string) => v || '-',
    },
    {
      title: 'Email', dataIndex: 'email', width: 180, ellipsis: true,
      render: (v: string) => v || '-',
    },
    {
      title: 'Hire Date', dataIndex: 'hireDate', width: 110,
      render: (v: string) => v ? dayjs(v).format('YYYY-MM-DD') : '-',
    },
    {
      title: 'Actions', width: 150, fixed: 'right',
      render: (_, record) => (
        <Space>
          <Tooltip title="Edit">
            <Button type="link" size="small" icon={<EditOutlined />} onClick={() => openEdit(record)} />
          </Tooltip>
          <Popconfirm
            title="Deactivate this employee?"
            onConfirm={() => handleDelete(record.id)}
          >
            <Tooltip title="Deactivate">
              <Button type="link" size="small" danger icon={<DeleteOutlined />} />
            </Tooltip>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  // ─── Flatten orgs for select ──────────────────────

  const flattenOrgs = (nodes: any[], prefix = ''): any[] => {
    return nodes.flatMap((n) => [
      { label: prefix + n.name, value: n.id },
      ...flattenOrgs(n.children || [], prefix + '　'),
    ]);
  };

  // ─── Render ───────────────────────────────────────

  return (
    <div className="page-container">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <Title level={2}>Employee Management</Title>
          <Typography.Text type="secondary">
            Total {total} employee records · Manage onboarding, transfers, and resignations
          </Typography.Text>
        </div>
        <Space>
          <Button icon={<ExportOutlined />}>Export</Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
            Add Employee
          </Button>
        </Space>
      </div>

      {/* Search bar */}
      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col xs={24} sm={8} md={6}>
          <Input
            placeholder="Search name / number / phone…"
            prefix={<SearchOutlined />}
            allowClear
            value={keyword}
            onChange={(e) => { setKeyword(e.target.value); setPage(1); }}
            onPressEnter={fetchData}
          />
        </Col>
        <Col xs={12} sm={6} md={4}>
          <Select
            placeholder="Status"
            allowClear
            style={{ width: '100%' }}
            value={statusFilter}
            onChange={(v) => { setStatusFilter(v); setPage(1); }}
            options={Object.entries(statusMap).map(([k, v]) => ({ label: v.label, value: Number(k) }))}
          />
        </Col>
        <Col xs={12} sm={6} md={4}>
          <Select
            placeholder="Organization"
            allowClear
            showSearch
            style={{ width: '100%' }}
            value={orgFilter}
            onChange={(v) => { setOrgFilter(v); setPage(1); }}
            options={flattenOrgs(orgs)}
            filterOption={(input, option) =>
              (option?.label as string)?.toLowerCase().includes(input.toLowerCase())
            }
          />
        </Col>
        <Col>
          <Button icon={<ReloadOutlined />} onClick={fetchData}>Refresh</Button>
        </Col>
      </Row>

      {/* Table */}
      <Table
        rowKey="id"
        columns={columns}
        dataSource={data}
        loading={loading}
        scroll={{ x: 1100 }}
        pagination={{
          current: page,
          pageSize,
          total,
          showSizeChanger: true,
          showTotal: (t) => `Total ${t} records`,
          onChange: (p, ps) => { setPage(p); setPageSize(ps); },
        }}
      />

      {/* Create / Edit Modal */}
      <Modal
        title={editingId ? 'Edit Employee' : 'Add Employee'}
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        onOk={handleSave}
        confirmLoading={saving}
        width={640}
        destroyOnClose
      >
        <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="employeeNo" label="Employee No." rules={[{ required: true }]}>
                <Input placeholder="e.g. EMP001" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="realName" label="Full Name" rules={[{ required: true }]}>
                <Input placeholder="Real name" />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="gender" label="Gender">
                <Select allowClear placeholder="Select gender" options={[
                  { label: 'Male', value: 1 }, { label: 'Female', value: 0 },
                ]} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="status" label="Status" rules={[{ required: true }]}>
                <Select options={Object.entries(statusMap).map(([k, v]) => ({
                  label: v.label, value: Number(k),
                }))} />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="phone" label="Phone">
                <Input placeholder="Phone number" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="email" label="Email">
                <Input placeholder="Email address" />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="birthday" label="Birthday">
                <DatePicker style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="hireDate" label="Hire Date">
                <DatePicker style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="orgId" label="Organization">
                <Select
                  allowClear showSearch placeholder="Select org"
                  options={flattenOrgs(orgs)}
                  filterOption={(input, option) =>
                    (option?.label as string)?.toLowerCase().includes(input.toLowerCase())
                  }
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="positionId" label="Position">
                <Select allowClear showSearch placeholder="Select position" options={
                  positions.map((p: any) => ({ label: p.name, value: p.id }))
                } />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="idCardNo" label="ID Card No.">
                <Input placeholder="18-digit ID number" maxLength={18} />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>
    </div>
  );
};

export default EmployeeList;
