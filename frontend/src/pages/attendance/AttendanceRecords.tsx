import { useState, useEffect, useCallback } from 'react';
import { Table, Tag, Typography, DatePicker, Select, Row, Col, Space, Button, Input } from 'antd';
import { ReloadOutlined, SearchOutlined } from '@ant-design/icons';
import { attendanceService, AttendanceRecord } from '@/services/attendance.service';
import { employeeService } from '@/services/employee.service';
import dayjs from 'dayjs';

const { Title, Text } = Typography;
const { RangePicker } = DatePicker;

const STATUS_MAP: Record<string, { color: string; label: string }> = {
  normal: { color: 'green', label: 'Normal' },
  late: { color: 'orange', label: 'Late' },
  early: { color: 'gold', label: 'Early Leave' },
  absent: { color: 'red', label: 'Absent' },
  overtime: { color: 'purple', label: 'Overtime' },
};

const AttendanceRecords = () => {
  const [data, setData] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [dateRange, setDateRange] = useState<[dayjs.Dayjs, dayjs.Dayjs]>([dayjs().startOf('month'), dayjs().endOf('month')]);
  const [statusFilter, setStatusFilter] = useState<string | undefined>();
  const [empFilter, setEmpFilter] = useState<string | undefined>();
  const [employees, setEmployees] = useState<any[]>([]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await attendanceService.getRecords({
        page, pageSize, status: statusFilter, employeeId: empFilter,
        startDate: dateRange[0].format('YYYY-MM-DD'),
        endDate: dateRange[1].format('YYYY-MM-DD'),
      });
      setData(res.list); setTotal(res.total);
    } catch { /* */ } finally { setLoading(false); }
  }, [page, pageSize, dateRange, statusFilter, empFilter]);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => { employeeService.list({ pageSize: 200 }).then(r => setEmployees(r.list)).catch(() => {}); }, []);

  const columns = [
    {
      title: 'Date', dataIndex: 'recordDate', width: 110,
      render: (v: string) => dayjs(v).format('MM-DD (ddd)'),
    },
    {
      title: 'Employee', width: 130,
      render: (_: any, r: AttendanceRecord) => (
        <div><strong>{r.employee?.realName || r.employeeName}</strong><br /><Text type="secondary" style={{ fontSize: 11 }}>{r.employee?.employeeNo || r.employeeNo}</Text></div>
      ),
    },
    {
      title: 'Shift', width: 130,
      render: (_: any, r: AttendanceRecord) => r.shift ? <span>{r.shift.name}<br /><Text type="secondary" style={{ fontSize: 11 }}>{r.shift.startTime}—{r.shift.endTime}</Text></span> : '-',
    },
    {
      title: 'Check In', dataIndex: 'checkIn', width: 100,
      render: (v: string) => v ? dayjs(v).format('HH:mm:ss') : <Tag color="red">Missing</Tag>,
    },
    {
      title: 'Check Out', dataIndex: 'checkOut', width: 100,
      render: (v: string) => v ? dayjs(v).format('HH:mm:ss') : <Tag>—</Tag>,
    },
    {
      title: 'Status', dataIndex: 'status', width: 100,
      render: (s: string) => { const m = STATUS_MAP[s] || { color: 'default', label: s }; return <Tag color={m.color}>{m.label}</Tag>; },
    },
    {
      title: 'Late', dataIndex: 'lateMinutes', width: 70,
      render: (v: number) => v > 0 ? <Text type="danger">{v}min</Text> : '-',
    },
    {
      title: 'Hours', dataIndex: 'workHours', width: 70,
      render: (v: number) => v > 0 ? `${v}h` : '-',
    },
    {
      title: 'Source', dataIndex: 'source', width: 80,
      render: (v: string) => <Tag>{v}</Tag>,
    },
  ];

  return (
    <div className="page-container">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between' }}>
        <div><Title level={2}>📋 Attendance Records</Title><Text type="secondary">{total} records · Late/early/overtime detection</Text></div>
        <Button icon={<ReloadOutlined />} onClick={fetchData}>Refresh</Button>
      </div>

      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col><RangePicker value={dateRange} onChange={(d) => { if (d) setDateRange([d[0]!, d[1]!]); setPage(1); }} allowClear={false} /></Col>
        <Col>
          <Select placeholder="Status" allowClear style={{ width: 130 }} value={statusFilter} onChange={(v) => { setStatusFilter(v); setPage(1); }}
            options={Object.entries(STATUS_MAP).map(([k, v]) => ({ label: v.label, value: k }))} />
        </Col>
        <Col>
          <Select placeholder="Employee" allowClear showSearch style={{ width: 200 }} value={empFilter} onChange={(v) => { setEmpFilter(v); setPage(1); }}
            options={employees.map((e: any) => ({ label: `${e.realName} (${e.employeeNo})`, value: e.id }))}
            filterOption={(input, option) => (option?.label as string)?.toLowerCase().includes(input.toLowerCase())} />
        </Col>
      </Row>

      <Table rowKey="id" columns={columns} dataSource={data} loading={loading} scroll={{ x: 1000 }}
        pagination={{ current: page, pageSize, total, showSizeChanger: true, showTotal: t => `Total ${t} records`, onChange: (p, ps) => { setPage(p); setPageSize(ps); } }} />
    </div>
  );
};

export default AttendanceRecords;
