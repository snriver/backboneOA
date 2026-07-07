import { useState, useEffect, useCallback } from 'react';
import {
  Card, Tree, Button, Space, Modal, Form, Input, InputNumber,
  Select, message, Popconfirm, Typography, Spin, Empty, Tag, Row, Col,
} from 'antd';
import {
  PlusOutlined, EditOutlined, DeleteOutlined,
  ApartmentOutlined, TeamOutlined, ReloadOutlined,
} from '@ant-design/icons';
import type { DataNode } from 'antd/es/tree';
import { orgService, OrgNode } from '@/services/org.service';

const { Title, Text } = Typography;

const OrgTreePage = () => {
  const [treeData, setTreeData] = useState<DataNode[]>([]);
  const [flatOrgs, setFlatOrgs] = useState<OrgNode[]>([]);
  const [loading, setLoading] = useState(false);

  // Modal
  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [parentId, setParentId] = useState<string | undefined>();
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm();

  // Selected node detail
  const [selectedOrg, setSelectedOrg] = useState<OrgNode | null>(null);

  // ─── Fetch ────────────────────────────────────────
  const fetchTree = useCallback(async () => {
    setLoading(true);
    try {
      const res = await orgService.tree();
      setFlatOrgs(flatten(res));
      setTreeData(convertToTreeData(res));
    } catch { /* handled */ }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchTree(); }, [fetchTree]);

  // ─── Helpers ──────────────────────────────────────

  const flatten = (nodes: OrgNode[]): OrgNode[] => {
    const result: OrgNode[] = [];
    const walk = (list: OrgNode[]) => {
      for (const n of list) {
        result.push(n);
        if (n.children) walk(n.children);
      }
    };
    walk(nodes);
    return result;
  };

  const convertToTreeData = (nodes: OrgNode[]): DataNode[] =>
    nodes.map((n) => ({
      key: n.id,
      title: (
        <Space>
          <span style={{ fontWeight: 500 }}>{n.name}</span>
          {n._count && (
            <Tag color="blue" style={{ fontSize: 11 }}>
              👤 {n._count.employees}
            </Tag>
          )}
        </Space>
      ),
      icon: <ApartmentOutlined />,
      children: n.children ? convertToTreeData(n.children) : undefined,
      // store full node for click handling
      ...({ __org: n } as any),
    }));

  // ─── Tree click → show detail ─────────────────────
  const handleSelect = (_: any, info: any) => {
    if (info.node && (info.node as any).__org) {
      const orgId = info.node.key as string;
      orgService.get(orgId).then(setSelectedOrg).catch(() => {});
    }
  };

  // ─── CRUD ─────────────────────────────────────────

  const openCreate = (pId?: string) => {
    setEditingId(null);
    setParentId(pId);
    form.resetFields();
    setModalVisible(true);
  };

  const openEdit = (org: OrgNode) => {
    setEditingId(org.id);
    setParentId(undefined);
    form.setFieldsValue(org);
    setModalVisible(true);
  };

  const handleSave = async () => {
    const values = await form.validateFields();
    setSaving(true);
    try {
      if (editingId) {
        await orgService.update(editingId, values);
        message.success('Organization updated');
      } else {
        await orgService.create({ ...values, parentId });
        message.success('Organization created');
      }
      setModalVisible(false);
      setSelectedOrg(null);
      fetchTree();
    } catch { /* error */ }
    finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => {
    try {
      await orgService.delete(id);
      message.success('Organization deleted');
      setSelectedOrg(null);
      fetchTree();
    } catch (e: any) {
      message.error(e?.message || 'Cannot delete');
    }
  };

  // ─── Parent select options ────────────────────────

  const parentOptions = flatOrgs
    .filter((o) => o.id !== editingId)
    .map((o) => ({ label: o.name, value: o.id }));

  // ─── Render ───────────────────────────────────────

  return (
    <div className="page-container">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <Title level={2}>Organization Structure</Title>
          <Text type="secondary">Manage departments, teams, and reporting lines</Text>
        </div>
        <Space>
          <Button icon={<ReloadOutlined />} onClick={fetchTree}>Refresh</Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => openCreate()}>
            Add Root Org
          </Button>
        </Space>
      </div>

      <Row gutter={24}>
        {/* Tree panel */}
        <Col xs={24} md={10}>
          <Card title={<><ApartmentOutlined /> Organization Tree</>} bodyStyle={{ minHeight: 400, padding: 16 }}>
            {loading ? (
              <div style={{ textAlign: 'center', padding: 60 }}><Spin /></div>
            ) : treeData.length === 0 ? (
              <Empty description="No organizations yet" />
            ) : (
              <Tree
                showIcon
                defaultExpandAll
                treeData={treeData}
                onSelect={handleSelect}
                titleRender={(node: any) => (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                    <span>{node.title}</span>
                    <Space
                      size={4}
                      style={{ opacity: 0.6 }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Button
                        type="text" size="small"
                        icon={<PlusOutlined />}
                        onClick={() => openCreate(node.key as string)}
                      />
                      <Button
                        type="text" size="small"
                        icon={<EditOutlined />}
                        onClick={() => {
                          const org = flatOrgs.find((o) => o.id === node.key);
                          if (org) openEdit(org);
                        }}
                      />
                      <Popconfirm
                        title="Delete this org and sub-orgs?"
                        onConfirm={() => handleDelete(node.key as string)}
                      >
                        <Button type="text" size="small" danger icon={<DeleteOutlined />} />
                      </Popconfirm>
                    </Space>
                  </div>
                )}
              />
            )}
          </Card>
        </Col>

        {/* Detail panel */}
        <Col xs={24} md={14}>
          <Card title={selectedOrg ? `📋 ${selectedOrg.name}` : 'Organization Detail'} bodyStyle={{ minHeight: 400 }}>
            {selectedOrg ? (
              <div>
                <Row gutter={[16, 16]}>
                  <Col span={12}>
                    <Text type="secondary">Name</Text>
                    <div><Text strong>{selectedOrg.name}</Text></div>
                  </Col>
                  <Col span={12}>
                    <Text type="secondary">Code</Text>
                    <div><Text>{selectedOrg.code || '-'}</Text></div>
                  </Col>
                  <Col span={12}>
                    <Text type="secondary">Manager</Text>
                    <div><Text>{selectedOrg.manager?.realName || '-'}</Text></div>
                  </Col>
                  <Col span={12}>
                    <Text type="secondary">Parent Org</Text>
                    <div><Text>{selectedOrg.parent?.name || '— Root —'}</Text></div>
                  </Col>
                  <Col span={12}>
                    <Text type="secondary">Sub-departments</Text>
                    <div><Text>{selectedOrg.children?.length || 0}</Text></div>
                  </Col>
                  <Col span={12}>
                    <Text type="secondary">Employees</Text>
                    <div><Text>{selectedOrg._count?.employees || selectedOrg.employees?.length || 0}</Text></div>
                  </Col>
                  {selectedOrg.description && (
                    <Col span={24}>
                      <Text type="secondary">Description</Text>
                      <div><Text>{selectedOrg.description}</Text></div>
                    </Col>
                  )}
                </Row>
                <div style={{ marginTop: 24 }}>
                  <Space>
                    <Button icon={<EditOutlined />} type="primary" ghost onClick={() => openEdit(selectedOrg)}>
                      Edit
                    </Button>
                    <Popconfirm title="Delete this organization?" onConfirm={() => handleDelete(selectedOrg.id)}>
                      <Button danger>Delete</Button>
                    </Popconfirm>
                  </Space>
                </div>
              </div>
            ) : (
              <Empty description="Select an organization from the tree to view details" />
            )}
          </Card>
        </Col>
      </Row>

      {/* Modal */}
      <Modal
        title={editingId ? 'Edit Organization' : 'Add Organization'}
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        onOk={handleSave}
        confirmLoading={saving}
        destroyOnClose
      >
        <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
          <Form.Item name="name" label="Name" rules={[{ required: true, message: 'Required' }]}>
            <Input placeholder="e.g. Engineering Department" />
          </Form.Item>
          <Form.Item name="code" label="Code">
            <Input placeholder="e.g. ENG (optional)" />
          </Form.Item>
          {!editingId && (
            <Form.Item name="parentId_display" label="Parent Org">
              <Select
                allowClear placeholder="None — root level"
                value={parentId}
                onChange={setParentId}
                options={parentOptions}
              />
            </Form.Item>
          )}
          <Form.Item name="sortOrder" label="Sort Order">
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="description" label="Description">
            <Input.TextArea rows={3} placeholder="Optional description" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default OrgTreePage;
