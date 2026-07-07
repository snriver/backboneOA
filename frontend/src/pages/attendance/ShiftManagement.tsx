import { useState, useEffect, useCallback } from 'react';
import { Table, Button, Space, Modal, Form, Input, InputNumber, Select, ColorPicker, Tag, message, Popconfirm, Typography, Row, Col, Card, DatePicker } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, ReloadOutlined, ClockCircleOutlined } from '@ant-design/icons';
import { attendanceService, Shift } from '@/services/attendance.service';
import { employeeService } from '@/services/employee.service';
import dayjs from 'dayjs';

const { Title, Text } = Typography;

const ShiftManagement = () => {
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm();

  // Schedule state
  const [scheduleDate, setScheduleDate] = useState(dayjs());
  const [schedules, setSchedules] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [schedVisible, setSchedVisible] = useState(false);
  const [schedForm] = Form.useForm();

  const fetchShifts = useCallback(async () => {
    setLoading(true);
    try { setShifts(await attendanceService.getShifts()); } catch { /* */ }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchShifts(); employeeService.list({ pageSize: 100 }).then(r => setEmployees(r.list)).catch(() => {}); }, [fetchShifts]);

  const openCreate = () => { setEditingId(null); form.resetFields(); setModalVisible(true); };
  const openEdit = (s: Shift) => { setEditingId(s.id); form.setFieldsValue(s); setModalVisible(true); };

  const handleSave = async () => {
    const values = await form.validateFields();
    setSaving(true);
    try {
      if (editingId) { await attendanceService.updateShift(editingId, values); message.success('Updated'); }
      else { await attendanceService.createShift(values); message.success('Created'); }
      setModalVisible(false); fetchShifts();
    } catch { /* */ } finally { setSaving(false); }
  };

  const shiftColumns = [
    { title: 'Name', dataIndex: 'name', render: (v: string) => <strong>{v}</strong> },
    { title: 'Code', dataIndex: 'code', render: (v: string) => <Tag>{v}</Tag> },
    { title: 'Time', render: (_: any, r: Shift) => <span>{r.startTime} — {r.endTime}</span> },
    { title: 'Grace', dataIndex: 'graceMinutes', render: (v: number) => `${v} min` },
    { title: 'Color', dataIndex: 'color', render: (v: string) => v ? <Tag color={v}>{v}</Tag> : '-' },
    { title: 'Schedules', render: (_: any, r: Shift) => <Tag color="blue">{r._count?.schedules ?? 0}</Tag> },
    {
      title: 'Actions', render: (_: any, r: Shift) => (
        <Space>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => openEdit(r)} />
          <Popconfirm title="Disable?" onConfirm={async () => { await attendanceService.deleteShift(r.id); fetchShifts(); }}>
            <Button type="link" size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  // ── Schedule modal ──
  const openSchedule = () => { schedForm.resetFields(); schedForm.setFieldsValue({ scheduleDate: scheduleDate }); setSchedVisible(true); };

  const handleSchedule = async () => {
    const vals = await schedForm.validateFields();
    await attendanceService.assignSchedule({
      employeeId: vals.employeeId, shiftId: vals.shiftId,
      scheduleDate: vals.scheduleDate.format('YYYY-MM-DD'),
    });
    message.success('Shift assigned');
    setSchedVisible(false);
    fetchSchedules();
  };

  const fetchSchedules = async () => {
    if (!scheduleDate) return;
    const weekEnd = scheduleDate.add(6, 'day').format('YYYY-MM-DD');
    const data = await attendanceService.getSchedules({ startDate: scheduleDate.format('YYYY-MM-DD'), endDate: weekEnd });
    setSchedules(data);
  };

  useEffect(() => { fetchSchedules(); }, [scheduleDate]);

  return (
    <div className="page-container">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between' }}>
        <div><Title level={2}><ClockCircleOutlined /> Shift & Schedule Management</Title><Text type="secondary">Define work shifts and assign employee schedules</Text></div>
        <Space><Button icon={<PlusOutlined />} type="primary" onClick={openCreate}>Add Shift</Button></Space>
      </div>

      <Row gutter={24}>
        <Col xs={24} lg={14}>
          <Card title="Shift Definitions" style={{ marginBottom: 24 }}>
            <Table rowKey="id" columns={shiftColumns} dataSource={shifts} loading={loading} pagination={false} size="small" />
          </Card>
        </Col>
        <Col xs={24} lg={10}>
          <Card title="Shift Schedule" extra={<Button size="small" icon={<PlusOutlined />} onClick={openSchedule}>Assign</Button>}>
            <DatePicker value={scheduleDate} onChange={(d) => setScheduleDate(d || dayjs())} style={{ marginBottom: 16 }} allowClear={false} />
            <Table rowKey="id" dataSource={schedules} size="small" pagination={false}
              columns={[
                { title: 'Employee', render: (_: any, r: any) => r.employee?.realName || '-' },
                { title: 'Shift', render: (_: any, r: any) => <Tag color={r.shift?.color}>{r.shift?.name}</Tag> },
                { title: 'Date', dataIndex: 'scheduleDate', render: (v: string) => dayjs(v).format('MM-DD') },
              ]}
            />
          </Card>
        </Col>
      </Row>

      {/* Shift Modal */}
      <Modal title={editingId ? 'Edit Shift' : 'Add Shift'} open={modalVisible} onCancel={() => setModalVisible(false)} onOk={handleSave} confirmLoading={saving} destroyOnClose>
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="Name" rules={[{ required: true }]}><Input placeholder="e.g. Morning Shift" /></Form.Item>
          <Form.Item name="code" label="Code" rules={[{ required: true }]}><Input placeholder="e.g. MORNING" /></Form.Item>
          <Row gutter={16}>
            <Col span={12}><Form.Item name="startTime" label="Start Time" rules={[{ required: true }]}><Input placeholder="09:00" /></Form.Item></Col>
            <Col span={12}><Form.Item name="endTime" label="End Time" rules={[{ required: true }]}><Input placeholder="18:00" /></Form.Item></Col>
          </Row>
          <Form.Item name="graceMinutes" label="Grace (min)"><InputNumber min={0} max={120} style={{ width: '100%' }} /></Form.Item>
          <Form.Item name="color" label="Color"><Input placeholder="e.g. blue, green, orange" /></Form.Item>
        </Form>
      </Modal>

      {/* Schedule Modal */}
      <Modal title="Assign Shift" open={schedVisible} onCancel={() => setSchedVisible(false)} onOk={handleSchedule} destroyOnClose>
        <Form form={schedForm} layout="vertical">
          <Form.Item name="scheduleDate" label="Date" rules={[{ required: true }]}><DatePicker style={{ width: '100%' }} /></Form.Item>
          <Form.Item name="employeeId" label="Employee" rules={[{ required: true }]}>
            <Select showSearch placeholder="Select employee" options={employees.map((e: any) => ({ label: `${e.realName} (${e.employeeNo})`, value: e.id }))} filterOption={(input, option) => (option?.label as string)?.toLowerCase().includes(input.toLowerCase())} />
          </Form.Item>
          <Form.Item name="shiftId" label="Shift" rules={[{ required: true }]}>
            <Select placeholder="Select shift" options={shifts.map(s => ({ label: `${s.name} (${s.startTime}-${s.endTime})`, value: s.id }))} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default ShiftManagement;
