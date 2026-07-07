import { useState, useEffect } from 'react';
import {
  Card, Table, Tag, Button, Modal, Form, Input, Space, Badge, Typography,
  message, Tabs, Descriptions, Timeline,
} from 'antd';
import {
  CheckCircleOutlined, CloseCircleOutlined, BellOutlined,
  AuditOutlined, ClockCircleOutlined, UserOutlined,
} from '@ant-design/icons';
import { workflowService, ProcessTask } from '@/services/workflow.service';
import dayjs from 'dayjs';

const { Title, Text } = Typography;

const ApprovalTasks = () => {
  const [tasks, setTasks] = useState<ProcessTask[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('pending');

  // Approval Modal
  const [approveVisible, setApproveVisible] = useState(false);
  const [approvingTask, setApprovingTask] = useState<ProcessTask | null>(null);
  const [approveAction, setApproveAction] = useState<'approved' | 'rejected'>('approved');
  const [approving, setApproving] = useState(false);
  const [commentForm] = Form.useForm();

  // Detail Modal
  const [detailVisible, setDetailVisible] = useState(false);
  const [detailInstance, setDetailInstance] = useState<any>(null);

  const fetchTasks = async () => {
    setLoading(true);
    try {
      const data = await workflowService.getMyTasks(activeTab === 'all' ? undefined : activeTab);
      setTasks(data);
    } catch { /* */ }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchTasks(); }, [activeTab]);

  const openApprove = (task: ProcessTask, action: 'approved' | 'rejected') => {
    setApprovingTask(task);
    setApproveAction(action);
    commentForm.resetFields();
    setApproveVisible(true);
  };

  const handleApprove = async () => {
    if (!approvingTask) return;
    setApproving(true);
    try {
      const comment = commentForm.getFieldValue('comment') || '';
      await workflowService.completeTask(approvingTask.id, { action: approveAction, comment });
      message.success(approveAction === 'approved' ? 'Approved!' : 'Rejected');
      setApproveVisible(false);
      fetchTasks();
    } catch { /* */ }
    finally { setApproving(false); }
  };

  const viewDetail = async (task: ProcessTask) => {
    try {
      const inst = await workflowService.getInstance(task.instanceId);
      setDetailInstance(inst);
      setDetailVisible(true);
    } catch { /* */ }
  };

  const taskColumns = [
    {
      title: 'Process', width: 250,
      render: (_: any, r: ProcessTask) => (
        <div>
          <div style={{ fontWeight: 500, marginBottom: 2 }}>{r.instance?.title || r.nodeName}</div>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {r.nodeName} · from {r.instance?.applicantName}
          </Text>
        </div>
      ),
    },
    {
      title: 'Type', dataIndex: ['instance', 'businessType'], width: 80,
      render: (v: string) => <Tag>{v?.toUpperCase()}</Tag>,
    },
    {
      title: 'Status', dataIndex: 'status', width: 90,
      render: (s: string) => {
        const m: Record<string, any> = { pending: { color: 'processing', label: 'Pending' }, approved: { color: 'green', label: 'Approved' }, rejected: { color: 'red', label: 'Rejected' } };
        return <Tag color={m[s]?.color}>{m[s]?.label || s}</Tag>;
      },
    },
    {
      title: 'Assigned', dataIndex: 'assignedAt', width: 140,
      render: (v: string) => dayjs(v).format('MM-DD HH:mm'),
    },
    {
      title: 'Due', dataIndex: 'dueAt', width: 140,
      render: (v: string) => v ? (
        <span style={{ color: new Date(v) < new Date() ? '#ff4d4f' : '#8c8c8c' }}>
          <ClockCircleOutlined /> {dayjs(v).format('MM-DD HH:mm')}
        </span>
      ) : <Text type="secondary">—</Text>,
    },
    {
      title: 'Actions', width: 200, fixed: 'right' as const,
      render: (_: any, r: ProcessTask) => r.status === 'pending' ? (
        <Space>
          <Button type="primary" size="small" icon={<CheckCircleOutlined />} onClick={() => openApprove(r, 'approved')}>
            Approve
          </Button>
          <Button danger size="small" icon={<CloseCircleOutlined />} onClick={() => openApprove(r, 'rejected')}>
            Reject
          </Button>
          <Button size="small" onClick={() => viewDetail(r)}>Detail</Button>
        </Space>
      ) : (
        <Space>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {r.status === 'approved' ? '✅ Approved' : '❌ Rejected'}
            {r.comment && ` — ${r.comment.slice(0, 20)}`}
          </Text>
          <Button size="small" onClick={() => viewDetail(r)}>Detail</Button>
        </Space>
      ),
    },
  ];

  return (
    <div className="page-container">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between' }}>
        <div>
          <Title level={2}><AuditOutlined /> My Approvals</Title>
          <Text type="secondary">Review and process pending approval tasks</Text>
        </div>
        <Badge count={tasks.filter(t => t.status === 'pending').length} overflowCount={99}>
          <BellOutlined style={{ fontSize: 24, color: '#1677ff' }} />
        </Badge>
      </div>

      <Tabs activeKey={activeTab} onChange={setActiveTab} items={[
        { key: 'pending', label: `⏳ Pending (${tasks.filter(t => t.status === 'pending').length})` },
        { key: 'approved', label: '✅ Approved' },
        { key: 'rejected', label: '❌ Rejected' },
        { key: 'all', label: 'All' },
      ]} />

      <Table rowKey="id" columns={taskColumns} dataSource={tasks} loading={loading}
        pagination={{ pageSize: 15 }} size="middle" />

      {/* Approve/Reject Modal */}
      <Modal
        title={approveAction === 'approved' ? '✅ Approve Task' : '❌ Reject Task'}
        open={approveVisible}
        onCancel={() => setApproveVisible(false)}
        onOk={handleApprove}
        confirmLoading={approving}
        okText={approveAction === 'approved' ? 'Approve' : 'Reject'}
        okButtonProps={{ danger: approveAction === 'rejected' }}
      >
        <div style={{ marginBottom: 16 }}>
          <Text strong>{approvingTask?.nodeName}</Text>
          <br />
          <Text type="secondary">{approvingTask?.instance?.title}</Text>
        </div>
        <Form form={commentForm} layout="vertical">
          <Form.Item name="comment" label="Comment">
            <Input.TextArea rows={4} placeholder={approveAction === 'approved' ? 'Approval comment (optional)' : 'Reason for rejection (optional)'} />
          </Form.Item>
        </Form>
      </Modal>

      {/* Process Detail Modal */}
      <Modal
        title="Process Detail"
        open={detailVisible}
        onCancel={() => setDetailVisible(false)}
        footer={null}
        width={640}
      >
        {detailInstance && (
          <div>
            <Descriptions column={2} size="small" bordered style={{ marginBottom: 16 }}>
              <Descriptions.Item label="Title">{detailInstance.title}</Descriptions.Item>
              <Descriptions.Item label="Status">
                <Tag color={detailInstance.status === 'approved' ? 'green' : detailInstance.status === 'rejected' ? 'red' : 'processing'}>
                  {detailInstance.status}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Applicant">{detailInstance.applicantName}</Descriptions.Item>
              <Descriptions.Item label="Process">{detailInstance.definition?.name}</Descriptions.Item>
              <Descriptions.Item label="Submitted">{dayjs(detailInstance.submittedAt).format('YYYY-MM-DD HH:mm:ss')}</Descriptions.Item>
              <Descriptions.Item label="Completed">{detailInstance.completedAt ? dayjs(detailInstance.completedAt).format('YYYY-MM-DD HH:mm:ss') : '—'}</Descriptions.Item>
            </Descriptions>

            {detailInstance.formData && (
              <Card size="small" title="Form Data" style={{ marginBottom: 16 }}>
                <pre style={{ fontSize: 12, margin: 0 }}>{JSON.stringify(detailInstance.formData, null, 2)}</pre>
              </Card>
            )}

            <Card size="small" title="Approval Timeline">
              <Timeline items={detailInstance.tasks?.map((t: any) => ({
                color: t.status === 'approved' ? 'green' : t.status === 'rejected' ? 'red' : 'blue',
                children: (
                  <div>
                    <div><Text strong>{t.nodeName}</Text> — <Tag>{t.status}</Tag></div>
                    <Text type="secondary" style={{ fontSize: 12 }}>
                      Assignee: {t.assigneeId?.slice(0, 8)}...
                      {t.comment && ` · "${t.comment}"`}
                    </Text>
                    <br />
                    <Text type="secondary" style={{ fontSize: 11 }}>
                      {t.completedAt ? dayjs(t.completedAt).format('MM-DD HH:mm') : dayjs(t.assignedAt).format('MM-DD HH:mm')}
                    </Text>
                  </div>
                ),
              }))} />
            </Card>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default ApprovalTasks;
