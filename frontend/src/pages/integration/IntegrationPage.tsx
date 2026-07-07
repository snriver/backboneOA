import { useState, useEffect, useCallback } from 'react';
import {
  Card, Table, Button, Space, Modal, Form, Input, InputNumber, Select, Tag,
  message, Popconfirm, Typography, Tabs, Row, Col, Descriptions, Badge, Tooltip,
} from 'antd';
import {
  PlusOutlined, EditOutlined, DeleteOutlined, ReloadOutlined,
  LinkOutlined, ThunderboltOutlined, SyncOutlined, ApiOutlined,
  SettingOutlined, CheckCircleOutlined, CloseCircleOutlined,
  CloudUploadOutlined, CloudDownloadOutlined,
} from '@ant-design/icons';
import { integrationService } from '@/services/integration.service';
import dayjs from 'dayjs';

const { Title, Text } = Typography;

const ENTITIES = [
  { label: 'Employees', value: 'employee' },
  { label: 'Organizations', value: 'org' },
  { label: 'Attendance', value: 'attendance' },
];

const IntegrationPage = () => {
  const [configs, setConfigs] = useState<any[]>([]);
  const [mappings, setMappings] = useState<any[]>([]);
  const [syncLogs, setSyncLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // Modals
  const [configModal, setConfigModal] = useState(false);
  const [mapModal, setMapModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingMapId, setEditingMapId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm();
  const [mapForm] = Form.useForm();

  // Sync
  const [syncing, setSyncing] = useState(false);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [c, m, l] = await Promise.all([
        integrationService.getConfigs(),
        integrationService.getMappings(),
        integrationService.getSyncLogs(),
      ]);
      setConfigs(c); setMappings(m); setSyncLogs(l);
    } catch { /* */ }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // ── Config CRUD ──────────────────────────────────

  const openConfig = (cfg?: any) => {
    if (cfg) { setEditingId(cfg.id); form.setFieldsValue(cfg); }
    else { setEditingId(null); form.resetFields(); form.setFieldsValue({ type: 'sap', authType: 'basic', timeout: 30000, retryCount: 3, retryDelay: 5000 }); }
    setConfigModal(true);
  };

  const saveConfig = async () => {
    const vals = await form.validateFields();
    setSaving(true);
    try {
      if (editingId) { await integrationService.updateConfig(editingId, vals); message.success('Updated'); }
      else { await integrationService.createConfig(vals); message.success('Created'); }
      setConfigModal(false); fetchAll();
    } catch { /* */ } finally { setSaving(false); }
  };

  const testConnection = async (id: string) => {
    try {
      const result = await integrationService.testConfig(id);
      if (result.success) message.success(`Connected! (${result.duration}ms)`);
      else message.error(result.error || 'Connection failed');
    } catch { message.error('Test failed'); }
  };

  const triggerSync = async (configId: string, entity: string, direction: string) => {
    setSyncing(true);
    try {
      const result = await integrationService.triggerSync({ configId, entity, direction });
      message.success(`Sync: ${result.recordCount} records`);
      fetchAll();
    } catch (e: any) { message.error(e?.message || 'Sync failed'); }
    finally { setSyncing(false); }
  };

  // ── Mapping CRUD ─────────────────────────────────

  const openMapping = (m?: any) => {
    if (m) {
      setEditingMapId(m.id);
      mapForm.setFieldsValue({ ...m, fieldsJson: JSON.stringify(m.fieldsJson, null, 2) });
    } else {
      setEditingMapId(null);
      mapForm.resetFields();
      mapForm.setFieldsValue({ direction: 'bidirectional', syncEnabled: true, syncFrequency: 'manual' });
    }
    setMapModal(true);
  };

  const saveMapping = async () => {
    const vals = await mapForm.validateFields();
    setSaving(true);
    try {
      const payload = { ...vals, fieldsJson: JSON.parse(vals.fieldsJson) };
      if (editingMapId) { await integrationService.updateMapping(editingMapId, payload); message.success('Updated'); }
      else { await integrationService.createMapping(payload); message.success('Created'); }
      setMapModal(false); fetchAll();
    } catch (e: any) { message.error(e?.message || 'Invalid JSON'); }
    finally { setSaving(false); }
  };

  // ── Render ───────────────────────────────────────

  return (
    <div className="page-container">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between' }}>
        <div><Title level={2}><ApiOutlined /> SAP Integration</Title><Text type="secondary">Configure connections, field mappings, and bi-directional sync</Text></div>
        <Button icon={<ReloadOutlined />} onClick={fetchAll}>Refresh</Button>
      </div>

      {/* ─── Connection Configs ─── */}
      <Card title={<><LinkOutlined /> SAP Connections</>} extra={<Button icon={<PlusOutlined />} onClick={() => openConfig()}>Add Connection</Button>} style={{ marginBottom: 24 }}>
        <Table rowKey="id" dataSource={configs} loading={loading} pagination={false} size="small"
          columns={[
            { title: 'Name', dataIndex: 'name', render: (v: string) => <strong>{v}</strong> },
            { title: 'Code', dataIndex: 'code', render: (v: string) => <Tag>{v}</Tag> },
            { title: 'Type', dataIndex: 'type', width: 80 },
            { title: 'URL', dataIndex: 'baseUrl', ellipsis: true, width: 200, render: (v: string) => <Text style={{ fontSize: 12 }}>{v}</Text> },
            { title: 'Auth', dataIndex: 'authType', width: 70, render: (v: string) => <Tag>{v}</Tag> },
            { title: 'Status', dataIndex: 'status', width: 80, render: (s: number) => s === 1 ? <Badge status="success" text="Enabled" /> : <Badge status="default" text="Disabled" /> },
            {
              title: 'Actions', width: 180,
              render: (_: any, r: any) => (
                <Space>
                  <Tooltip title="Test"><Button type="link" size="small" icon={<ThunderboltOutlined />} onClick={() => testConnection(r.id)} /></Tooltip>
                  <Button type="link" size="small" icon={<EditOutlined />} onClick={() => openConfig(r)} />
                  <Popconfirm title="Delete?" onConfirm={async () => { await integrationService.deleteConfig(r.id); fetchAll(); }}><Button type="link" size="small" danger icon={<DeleteOutlined />} /></Popconfirm>
                </Space>
              ),
            },
          ]}
        />
      </Card>

      {/* ─── Data Mappings + Sync ─── */}
      <Row gutter={24}>
        <Col xs={24} lg={12}>
          <Card title={<><SettingOutlined /> Field Mappings</>} extra={<Button icon={<PlusOutlined />} size="small" onClick={() => openMapping()}>Add Mapping</Button>} style={{ marginBottom: 24 }}>
            <Table rowKey="id" dataSource={mappings} loading={loading} pagination={false} size="small"
              columns={[
                { title: 'Entity', dataIndex: 'entity', width: 100, render: (v: string) => <Tag color="blue">{v}</Tag> },
                { title: 'Direction', dataIndex: 'direction', width: 100, render: (v: string) => <Tag>{v}</Tag> },
                { title: 'Fields', render: (_: any, r: any) => <Text style={{ fontSize: 12 }}>{(r.fieldsJson as any[])?.length || 0} mappings</Text> },
                { title: 'Sync', dataIndex: 'syncFrequency', width: 80, render: (v: string) => <Tag color="green">{v}</Tag> },
                { title: '', width: 100,
                  render: (_: any, r: any) => (
                    <Space size={2}>
                      <Tooltip title="Import"><Button type="text" size="small" loading={syncing} icon={<CloudDownloadOutlined />} onClick={() => triggerSync(r.configId, r.entity, 'import')} /></Tooltip>
                      <Tooltip title="Export"><Button type="text" size="small" loading={syncing} icon={<CloudUploadOutlined />} onClick={() => triggerSync(r.configId, r.entity, 'export')} /></Tooltip>
                      <Button type="link" size="small" icon={<EditOutlined />} onClick={() => openMapping(r)} />
                    </Space>
                  ),
                },
              ]}
            />
          </Card>
        </Col>

        <Col xs={24} lg={12}>
          <Card title={<><SyncOutlined /> Sync Logs</>} style={{ marginBottom: 24 }}>
            <Table rowKey="id" dataSource={syncLogs.slice(0, 15)} loading={loading} pagination={false} size="small"
              columns={[
                { title: 'Entity', dataIndex: 'entity', width: 80, render: (v: string) => <Tag>{v}</Tag> },
                { title: 'Dir', dataIndex: 'direction', width: 60, render: (v: string) => v === 'import' ? <CloudDownloadOutlined /> : <CloudUploadOutlined /> },
                { title: 'Status', dataIndex: 'status', width: 80,
                  render: (s: string) => {
                    const m: Record<string, any> = { success: { color: 'green', icon: <CheckCircleOutlined /> }, failed: { color: 'red', icon: <CloseCircleOutlined /> }, running: { color: 'processing', icon: <SyncOutlined spin /> } };
                    return <Tag color={m[s]?.color}>{m[s]?.icon} {s}</Tag>;
                  },
                },
                { title: 'Records', dataIndex: 'recordCount', width: 70 },
                { title: 'Errors', dataIndex: 'errorCount', width: 60, render: (v: number) => v > 0 ? <Tag color="red">{v}</Tag> : <Tag>0</Tag> },
                { title: 'Time', dataIndex: 'createdAt', width: 120, render: (v: string) => dayjs(v).format('MM-DD HH:mm') },
              ]}
            />
          </Card>
        </Col>
      </Row>

      {/* Config Modal */}
      <Modal title={editingId ? 'Edit Connection' : 'Add SAP Connection'} open={configModal} onCancel={() => setConfigModal(false)} onOk={saveConfig} confirmLoading={saving} width={560} destroyOnClose>
        <Form form={form} layout="vertical">
          <Row gutter={16}>
            <Col span={12}><Form.Item name="name" label="Name" rules={[{ required: true }]}><Input placeholder="SAP S/4HANA Production" /></Form.Item></Col>
            <Col span={12}><Form.Item name="code" label="Code" rules={[{ required: true }]}><Input placeholder="sap_prod" /></Form.Item></Col>
          </Row>
          <Form.Item name="baseUrl" label="Base URL" rules={[{ required: true }]}><Input placeholder="https://sap-server:44300" /></Form.Item>
          <Row gutter={16}>
            <Col span={8}><Form.Item name="type" label="Type"><Select options={[{ label: 'SAP', value: 'sap' }, { label: 'SuccessFactors', value: 'successfactors' }, { label: 'Custom', value: 'custom' }]} /></Form.Item></Col>
            <Col span={8}><Form.Item name="authType" label="Auth"><Select options={[{ label: 'Basic', value: 'basic' }, { label: 'OAuth2', value: 'oauth2' }]} /></Form.Item></Col>
            <Col span={8}><Form.Item name="clientId" label="Client"><Input placeholder="100" /></Form.Item></Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}><Form.Item name="username" label="Username"><Input /></Form.Item></Col>
            <Col span={12}><Form.Item name="password" label="Password"><Input.Password /></Form.Item></Col>
          </Row>
          <Row gutter={16}>
            <Col span={8}><Form.Item name="timeout" label="Timeout (ms)"><InputNumber style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={8}><Form.Item name="retryCount" label="Retries"><InputNumber style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={8}><Form.Item name="retryDelay" label="Retry Delay (ms)"><InputNumber style={{ width: '100%' }} /></Form.Item></Col>
          </Row>
        </Form>
      </Modal>

      {/* Mapping Modal */}
      <Modal title={editingMapId ? 'Edit Mapping' : 'Add Data Mapping'} open={mapModal} onCancel={() => setMapModal(false)} onOk={saveMapping} confirmLoading={saving} width={640} destroyOnClose>
        <Form form={mapForm} layout="vertical">
          <Row gutter={16}>
            <Col span={12}><Form.Item name="configId" label="Connection" rules={[{ required: true }]}><Select options={configs.filter(c => c.status === 1).map(c => ({ label: c.name, value: c.id }))} /></Form.Item></Col>
            <Col span={12}><Form.Item name="entity" label="Entity" rules={[{ required: true }]}><Select options={ENTITIES} /></Form.Item></Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}><Form.Item name="direction" label="Direction"><Select options={[{ label: 'Import', value: 'import' }, { label: 'Export', value: 'export' }, { label: 'Bidirectional', value: 'bidirectional' }]} /></Form.Item></Col>
            <Col span={12}><Form.Item name="syncFrequency" label="Sync Frequency"><Select options={[{ label: 'Manual', value: 'manual' }, { label: 'Hourly', value: 'hourly' }, { label: 'Daily', value: 'daily' }]} /></Form.Item></Col>
          </Row>
          <Form.Item name="fieldsJson" label="Field Mappings (JSON)" rules={[{ required: true }]} extra="Array of {source: SAP field, target: SmartHub field, transform?: 'uppercase'|'lowercase'|'date'|'number'|'boolean'}">
            <Input.TextArea rows={8} placeholder={`[{"source":"PERNR","target":"employeeNo"},{"source":"CNAME","target":"realName"},{"source":"GBDAT","target":"birthday","transform":"date"}]`} style={{ fontFamily: 'monospace', fontSize: 12 }} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default IntegrationPage;
