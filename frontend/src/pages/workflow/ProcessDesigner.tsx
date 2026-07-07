import { useState, useEffect } from 'react';
import {
  Card, Button, Space, Table, Modal, Form, Input, Select, InputNumber,
  message, Popconfirm, Typography, Tag, Tabs, Row, Col, Badge, Tooltip,
} from 'antd';
import {
  PlusOutlined, EditOutlined, DeleteOutlined, PlayCircleOutlined,
  SaveOutlined, ArrowRightOutlined, NodeIndexOutlined, ApartmentOutlined,
  CheckCircleOutlined, ClockCircleOutlined, UserOutlined, BranchesOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { workflowService, ProcessDefinition } from '@/services/workflow.service';

const { Title, Text } = Typography;

const NODE_TYPES = [
  { label: 'Start', value: 'start', color: 'green', icon: <PlayCircleOutlined /> },
  { label: 'Approval', value: 'approval', color: 'blue', icon: <CheckCircleOutlined /> },
  { label: 'CC (Notification)', value: 'cc', color: 'cyan', icon: <UserOutlined /> },
  { label: 'Condition', value: 'condition', color: 'orange', icon: <BranchesOutlined /> },
  { label: 'Parallel Fork', value: 'parallel', color: 'purple', icon: <NodeIndexOutlined /> },
  { label: 'End', value: 'end', color: 'red', icon: <ClockCircleOutlined /> },
];

const DEFAULT_FLOW = {
  nodes: [
    { id: 'start', type: 'start', label: 'Start', data: {} },
    { id: 'approval_1', type: 'approval', label: 'Manager Approval', data: { assigneeType: 'org_manager', timeoutHours: 48 } },
    { id: 'end', type: 'end', label: 'End', data: {} },
  ],
  edges: [
    { id: 'e1', source: 'start', target: 'approval_1' },
    { id: 'e2', source: 'approval_1', target: 'end' },
  ],
};

const ProcessDesigner = () => {
  const [defs, setDefs] = useState<ProcessDefinition[]>([]);
  const [loading, setLoading] = useState(false);

  // Editor state
  const [designerVisible, setDesignerVisible] = useState(false);
  const [editingDef, setEditingDef] = useState<ProcessDefinition | null>(null);
  const [flow, setFlow] = useState<any>(DEFAULT_FLOW);
  const [defForm] = Form.useForm();

  // Node/Edge editor
  const [nodeForm] = Form.useForm();
  const [edgeForm] = Form.useForm();
  const [editingNode, setEditingNode] = useState<any>(null);
  const [nodeModalVisible, setNodeModalVisible] = useState(false);
  const [edgeModalVisible, setEdgeModalVisible] = useState(false);

  const fetchDefs = async () => {
    setLoading(true);
    try { setDefs(await workflowService.getDefs()); } catch { /* */ }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchDefs(); }, []);

  // ── Designer ──────────────────────────────────────

  const openDesigner = (def?: ProcessDefinition) => {
    if (def) {
      setEditingDef(def);
      setFlow(def.flowJson);
      defForm.setFieldsValue(def);
    } else {
      setEditingDef(null);
      setFlow(DEFAULT_FLOW);
      defForm.resetFields();
    }
    setDesignerVisible(true);
  };

  const saveDefinition = async () => {
    const values = await defForm.validateFields();
    try {
      if (editingDef) {
        await workflowService.updateDef(editingDef.id, { ...values, flowJson: flow });
        message.success('Definition updated');
      } else {
        await workflowService.createDef({ ...values, category: 'OA', flowJson: flow });
        message.success('Definition created');
      }
      setDesignerVisible(false);
      fetchDefs();
    } catch { /* */ }
  };

  // ── Node editing ──────────────────────────────────

  const addNode = () => {
    setEditingNode(null);
    nodeForm.resetFields();
    nodeForm.setFieldsValue({ type: 'approval' });
    setNodeModalVisible(true);
  };

  const editNode = (node: any) => {
    setEditingNode(node);
    nodeForm.setFieldsValue(node);
    nodeForm.setFieldsValue({ 'data.assigneeType': node.data?.assigneeType, 'data.assigneeValue': node.data?.assigneeValue, 'data.timeoutHours': node.data?.timeoutHours });
    setNodeModalVisible(true);
  };

  const saveNode = () => {
    const values = nodeForm.getFieldsValue();
    const newNode = {
      id: editingNode?.id || `${values.type}_${Date.now()}`,
      type: values.type,
      label: values.label || values.type,
      data: {
        assigneeType: values['data.assigneeType'],
        assigneeValue: values['data.assigneeValue'],
        timeoutHours: values['data.timeoutHours'],
      },
    };
    const nodes = editingNode
      ? flow.nodes.map((n: any) => (n.id === editingNode.id ? newNode : n))
      : [...flow.nodes, newNode];
    setFlow({ ...flow, nodes });
    setNodeModalVisible(false);
  };

  const deleteNode = (nodeId: string) => {
    setFlow({
      nodes: flow.nodes.filter((n: any) => n.id !== nodeId),
      edges: flow.edges.filter((e: any) => e.source !== nodeId && e.target !== nodeId),
    });
  };

  // ── Edge editing ──────────────────────────────────

  const addEdge = () => {
    edgeForm.resetFields();
    setEdgeModalVisible(true);
  };

  const saveEdge = () => {
    const values = edgeForm.getFieldsValue();
    const newEdge = { id: `e_${Date.now()}`, source: values.source, target: values.target, condition: values.condition || null };
    setFlow({ ...flow, edges: [...flow.edges, newEdge] });
    setEdgeModalVisible(false);
  };

  const deleteEdge = (edgeId: string) => {
    setFlow({ ...flow, edges: flow.edges.filter((e: any) => e.id !== edgeId) });
  };

  // ── Visual flow rendering ─────────────────────────

  const renderFlowPreview = () => {
    // Build adjacency list
    const nodeMap = new Map(flow.nodes.map((n: any) => [n.id, n]));
    const outgoing = new Map<string, any[]>();
    for (const e of flow.edges) {
      if (!outgoing.has(e.source)) outgoing.set(e.source, []);
      outgoing.get(e.source)!.push(e);
    }

    // Find start
    const startNode = flow.nodes.find((n: any) => n.type === 'start');

    const renderNode = (node: any, depth: number = 0): React.ReactNode => {
      const typeInfo = NODE_TYPES.find((t) => t.value === node.type) || NODE_TYPES[0];
      const edges = outgoing.get(node.id) || [];

      return (
        <div key={node.id} style={{ marginLeft: depth * 24 }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 8,
            padding: '8px 16px', borderRadius: 8, margin: '4px 0',
            border: `1px solid ${node.type === 'start' ? '#52c41a' : node.type === 'end' ? '#ff4d4f' : '#1677ff'}`,
            background: '#fff', minWidth: 160,
          }}>
            <span>{typeInfo.icon}</span>
            <div>
              <div style={{ fontWeight: 600, fontSize: 13 }}>{node.label}</div>
              <div style={{ fontSize: 11, color: '#8c8c8c' }}>
                <Tag color={typeInfo.color} style={{ fontSize: 10 }}>{typeInfo.label}</Tag>
                {node.data?.assigneeType && `→ by ${node.data.assigneeType}`}
                {node.data?.timeoutHours && ` · ${node.data.timeoutHours}h timeout`}
              </div>
            </div>
            <Space size={4}>
              <Button type="text" size="small" icon={<EditOutlined />} onClick={() => editNode(node)} />
              {node.type !== 'start' && node.type !== 'end' && (
                <Button type="text" size="small" danger icon={<DeleteOutlined />} onClick={() => deleteNode(node.id)} />
              )}
            </Space>
          </div>
          {edges.map((e: any) => (
            <div key={e.id} style={{ marginLeft: 20, borderLeft: '2px solid #d9d9d9', paddingLeft: 12 }}>
              <div style={{ fontSize: 11, color: '#8c8c8c', padding: '2px 0' }}>
                {e.condition ? `↳ if [${e.condition}]` : '↳'}
                <Button type="text" size="small" danger style={{ fontSize: 10 }} onClick={() => deleteEdge(e.id)}>×</Button>
              </div>
              {nodeMap.has(e.target) && renderNode(nodeMap.get(e.target), depth)}
            </div>
          ))}
        </div>
      );
    };

    return startNode ? renderNode(startNode) : <Text type="secondary">Add a Start node to begin</Text>;
  };

  // ── Definition list columns ───────────────────────

  const columns: ColumnsType<ProcessDefinition> = [
    { title: 'Name', dataIndex: 'name', render: (v: string) => <strong>{v}</strong> },
    { title: 'Code', dataIndex: 'code', render: (v: string) => <Tag color="blue">{v}</Tag> },
    { title: 'Category', dataIndex: 'category', width: 80 },
    { title: 'Version', dataIndex: 'version', width: 60, render: (v: number) => `v${v}` },
    {
      title: 'Status', dataIndex: 'status', width: 90,
      render: (s: number) => s === 1 ? <Tag color="green">Published</Tag> : s === 0 ? <Tag>Draft</Tag> : <Tag color="red">Archived</Tag>,
    },
    {
      title: 'Actions', width: 180,
      render: (_, record) => (
        <Space>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => openDesigner(record)}>Edit</Button>
          <Popconfirm title="Archive?" onConfirm={async () => { await workflowService.deleteDef(record.id); fetchDefs(); }}>
            <Button type="link" size="small" danger>Archive</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  // ── Render ───────────────────────────────────────

  return (
    <div className="page-container">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between' }}>
        <div>
          <Title level={2}><ApartmentOutlined /> Process Designer</Title>
          <Text type="secondary">Create and manage workflow process definitions</Text>
        </div>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => openDesigner()}>
          New Process
        </Button>
      </div>

      <Table rowKey="id" columns={columns} dataSource={defs} loading={loading} pagination={false} />

      {/* ── Designer Drawer ── */}
      <Modal
        title={editingDef ? `Edit: ${editingDef.name}` : 'New Process Definition'}
        open={designerVisible}
        onCancel={() => setDesignerVisible(false)}
        onOk={saveDefinition}
        width={1000}
        style={{ top: 20 }}
        destroyOnClose
      >
        <Row gutter={24}>
          {/* Definition info */}
          <Col span={8}>
            <Card size="small" title="Process Info" style={{ marginBottom: 16 }}>
              <Form form={defForm} layout="vertical">
                <Form.Item name="name" label="Name" rules={[{ required: true }]}>
                  <Input placeholder="e.g. Leave Approval" />
                </Form.Item>
                <Form.Item name="code" label="Code" rules={[{ required: true }]}>
                  <Input placeholder="e.g. leave_approval" />
                </Form.Item>
                <Form.Item name="description" label="Description">
                  <Input.TextArea rows={2} />
                </Form.Item>
                {editingDef && (
                  <Form.Item name="status" label="Status">
                    <Select options={[{ label: 'Draft', value: 0 }, { label: 'Published', value: 1 }, { label: 'Archived', value: 2 }]} />
                  </Form.Item>
                )}
              </Form>
            </Card>

            <Card size="small" title="Nodes & Edges" extra={
              <Space size={4}>
                <Button size="small" icon={<PlusOutlined />} onClick={addNode}>Node</Button>
                <Button size="small" icon={<ArrowRightOutlined />} onClick={addEdge}>Edge</Button>
              </Space>
            }>
              <div style={{ maxHeight: 300, overflow: 'auto', fontSize: 12 }}>
                {flow.nodes.map((n: any) => {
                  const ti = NODE_TYPES.find((t) => t.value === n.type);
                  return (
                    <div key={n.id} style={{ padding: '4px 0', borderBottom: '1px solid #f0f0f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span><Tag color={ti?.color}>{ti?.label}</Tag> {n.label}</span>
                      <Space size={2}>
                        <Button type="text" size="small" onClick={() => editNode(n)}><EditOutlined /></Button>
                        {n.type !== 'start' && n.type !== 'end' && <Button type="text" size="small" danger onClick={() => deleteNode(n.id)}><DeleteOutlined /></Button>}
                      </Space>
                    </div>
                  );
                })}
                <div style={{ marginTop: 8, fontSize: 11, color: '#8c8c8c' }}>
                  {flow.edges.length} edge(s) · {flow.nodes.length} node(s)
                </div>
              </div>
            </Card>
          </Col>

          {/* Flow preview */}
          <Col span={16}>
            <Card size="small" title="Flow Preview" bodyStyle={{ minHeight: 400, background: '#fafafa', borderRadius: 8, padding: 24 }}>
              {renderFlowPreview()}
            </Card>
          </Col>
        </Row>
      </Modal>

      {/* Node Modal */}
      <Modal title={editingNode ? 'Edit Node' : 'Add Node'} open={nodeModalVisible} onCancel={() => setNodeModalVisible(false)} onOk={saveNode} destroyOnClose>
        <Form form={nodeForm} layout="vertical">
          <Form.Item name="type" label="Type" rules={[{ required: true }]}>
            <Select options={NODE_TYPES.map((t) => ({ label: `${t.label} — ${t.value}`, value: t.value }))} />
          </Form.Item>
          <Form.Item name="label" label="Label" rules={[{ required: true }]}>
            <Input placeholder="e.g. Department Manager Approval" />
          </Form.Item>
          <Form.Item name="data.assigneeType" label="Assignee Type">
            <Select allowClear placeholder="Auto-assign" options={[
              { label: 'User (by ID)', value: 'user' },
              { label: 'Role', value: 'role' },
              { label: 'Org Manager', value: 'org_manager' },
            ]} />
          </Form.Item>
          <Form.Item name="data.assigneeValue" label="Assignee Value">
            <Input placeholder="User ID / Role code (e.g. manager)" />
          </Form.Item>
          <Form.Item name="data.timeoutHours" label="Timeout (hours)">
            <InputNumber min={0} max={720} style={{ width: '100%' }} placeholder="e.g. 48" />
          </Form.Item>
        </Form>
      </Modal>

      {/* Edge Modal */}
      <Modal title="Add Edge" open={edgeModalVisible} onCancel={() => setEdgeModalVisible(false)} onOk={saveEdge} destroyOnClose>
        <Form form={edgeForm} layout="vertical">
          <Form.Item name="source" label="From Node" rules={[{ required: true }]}>
            <Select options={flow.nodes.map((n: any) => ({ label: `${n.label} (${n.type})`, value: n.id }))} />
          </Form.Item>
          <Form.Item name="target" label="To Node" rules={[{ required: true }]}>
            <Select options={flow.nodes.map((n: any) => ({ label: `${n.label} (${n.type})`, value: n.id }))} />
          </Form.Item>
          <Form.Item name="condition" label="Condition (optional)">
            <Input placeholder='e.g. days > 3  or  amount >= 5000' />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default ProcessDesigner;
