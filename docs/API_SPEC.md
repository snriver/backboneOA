# SmartHub OAHR — API Specification v1.0

**Base URL**: `http://localhost:3000/api/v1`
**Swagger**: `http://localhost:3000/api/docs`
**Auth**: Bearer JWT (access token, 30min expiry) + Refresh token (7 days)

---

## Authentication

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/auth/login` | No | Login — returns access + refresh tokens |
| POST | `/auth/register` | No | Register new user |
| POST | `/auth/refresh` | No | Refresh access token |
| POST | `/auth/logout` | Yes | Logout (revoke tokens) |
| GET | `/auth/profile` | Yes | Current user + permissions |
| POST | `/auth/change-password` | Yes | Change password |

## Users

| Method | Endpoint | Permissions | Description |
|--------|----------|-------------|-------------|
| GET | `/users` | `user:read` | List users (paginated, filterable) |
| POST | `/users` | `user:create` | Create user |
| GET | `/users/:id` | `user:read` | Get user detail |
| PUT | `/users/:id` | `user:update` | Update user |
| DELETE | `/users/:id` | `user:delete` | Soft-delete user |
| POST | `/users/:id/roles` | `user:assign-role` | Assign roles |

## Roles & Permissions

| Method | Endpoint | Permissions | Description |
|--------|----------|-------------|-------------|
| GET | `/roles` | `role:read` | List roles |
| POST | `/roles` | `role:create` | Create role |
| GET | `/roles/:id` | `role:read` | Role detail + permissions + users |
| PUT | `/roles/:id` | `role:update` | Update role |
| DELETE | `/roles/:id` | `role:delete` | Delete role |
| POST | `/roles/:id/permissions` | `role:assign-permission` | Assign permissions to role |
| GET | `/permissions` | `permission:read` | List permissions (grouped by resource) |
| POST | `/permissions` | `permission:create` | Create permission |

## Organizations

| Method | Endpoint | Permissions | Description |
|--------|----------|-------------|-------------|
| GET | `/organizations` | `org:read` | Get org tree |
| POST | `/organizations` | `org:create` | Create organization |
| GET | `/organizations/:id` | `org:read` | Org detail |
| PUT | `/organizations/:id` | `org:update` | Update org |
| DELETE | `/organizations/:id` | `org:delete` | Delete org |

## Positions

| Method | Endpoint | Permissions | Description |
|--------|----------|-------------|-------------|
| GET | `/positions` | `employee:read` | List positions |
| GET | `/positions/active` | `employee:read` | Active positions (dropdown) |
| POST | `/positions` | `employee:create` | Create position |
| GET | `/positions/:id` | `employee:read` | Position detail |
| PUT | `/positions/:id` | `employee:update` | Update position |
| DELETE | `/positions/:id` | `employee:delete` | Delete position |

## Employees

| Method | Endpoint | Permissions | Description |
|--------|----------|-------------|-------------|
| GET | `/employees` | `employee:read` | List employees (paginated) |
| POST | `/employees` | `employee:create` | Create employee |
| GET | `/employees/:id` | `employee:read` | Employee detail |
| PUT | `/employees/:id` | `employee:update` | Update employee |
| DELETE | `/employees/:id` | `employee:delete` | Deactivate employee |

## Workflow Engine

| Method | Endpoint | Permissions | Description |
|--------|----------|-------------|-------------|
| POST | `/workflow/definitions` | `workflow:create` | Create process definition |
| GET | `/workflow/definitions` | `workflow:read` | List definitions |
| GET | `/workflow/definitions/:id` | `workflow:read` | Definition detail + flow JSON |
| PUT | `/workflow/definitions/:id` | `workflow:update` | Update definition |
| DELETE | `/workflow/definitions/:id` | `workflow:delete` | Archive definition |
| POST | `/workflow/instances` | `workflow:start` | Start process instance |
| GET | `/workflow/instances/my` | `workflow:read` | My submitted instances |
| GET | `/workflow/instances/:id` | `workflow:read` | Instance detail + tasks + timeline |
| POST | `/workflow/instances/:id/cancel` | `workflow:start` | Cancel instance |
| GET | `/workflow/tasks/my` | `workflow:read` | My pending/done tasks |
| GET | `/workflow/tasks/count` | `workflow:read` | Pending task count |
| POST | `/workflow/tasks/:id/complete` | `workflow:approve` | Approve or reject task |

## Form Templates

| Method | Endpoint | Permissions | Description |
|--------|----------|-------------|-------------|
| GET | `/form-templates` | `workflow:read` | List form templates |
| POST | `/form-templates` | `workflow:create` | Create form template |
| GET | `/form-templates/:id` | `workflow:read` | Template detail |
| PUT | `/form-templates/:id` | `workflow:update` | Update template |
| DELETE | `/form-templates/:id` | `workflow:delete` | Disable template |

## Leave Requests

| Method | Endpoint | Permissions | Description |
|--------|----------|-------------|-------------|
| GET | `/leaves` | `oa:leave:read` | List leave requests |
| POST | `/leaves` | `oa:leave:create` | Submit leave (with workflow) |
| GET | `/leaves/:id` | `oa:leave:read` | Leave detail |
| POST | `/leaves/:id/cancel` | `oa:leave:create` | Cancel leave |

## Expense Requests

| Method | Endpoint | Permissions | Description |
|--------|----------|-------------|-------------|
| GET | `/expenses` | `oa:expense:read` | List expense requests |
| POST | `/expenses` | `oa:expense:create` | Submit expense (with workflow) |
| GET | `/expenses/:id` | `oa:expense:read` | Expense detail |
| POST | `/expenses/:id/cancel` | `oa:expense:create` | Cancel expense |

## Attendance

| Method | Endpoint | Permissions | Description |
|--------|----------|-------------|-------------|
| GET | `/shifts` | `attendance:read` | List shifts |
| POST | `/shifts` | `attendance:manage` | Create shift |
| PUT | `/shifts/:id` | `attendance:manage` | Update shift |
| DELETE | `/shifts/:id` | `attendance:manage` | Disable shift |
| GET | `/schedules` | `attendance:read` | Query schedules by date range |
| POST | `/schedules` | `attendance:manage` | Assign schedule |
| POST | `/schedules/batch` | `attendance:manage` | Batch assign |
| DELETE | `/schedules/:id` | `attendance:manage` | Remove schedule |
| POST | `/attendance/check-in` | `attendance:checkin` | Check-in |
| POST | `/attendance/check-out` | `attendance:checkin` | Check-out |
| GET | `/attendance/records` | `attendance:read` | Query records |
| GET | `/attendance/today-stats` | `attendance:read` | Today's summary |
| GET | `/attendance/monthly-report` | `attendance:read` | Monthly chart data |
| GET | `/attendance-devices` | `attendance:read` | List devices |
| POST | `/attendance-devices` | `attendance:manage` | Register device |

## SAP Integration

| Method | Endpoint | Permissions | Description |
|--------|----------|-------------|-------------|
| GET | `/integration/configs` | `integration:read` | List configs |
| POST | `/integration/configs` | `integration:manage` | Create config |
| GET | `/integration/configs/:id` | `integration:read` | Config detail |
| PUT | `/integration/configs/:id` | `integration:manage` | Update config |
| DELETE | `/integration/configs/:id` | `integration:manage` | Delete config |
| POST | `/integration/configs/:id/test` | `integration:manage` | Test connection |
| GET | `/integration/mappings` | `integration:read` | List mappings |
| POST | `/integration/mappings` | `integration:manage` | Create mapping |
| PUT | `/integration/mappings/:id` | `integration:manage` | Update mapping |
| DELETE | `/integration/mappings/:id` | `integration:manage` | Delete mapping |
| POST | `/integration/sync` | `integration:sync` | Trigger sync |
| GET | `/integration/sync-logs` | `integration:read` | View sync logs |

## WeCom Integration

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/wecom/js-config` | Yes | JS-SDK config (wx.config) |
| GET | `/wecom/oauth/callback` | No | OAuth2 callback |
| GET | `/wecom/oauth/url` | No | Get OAuth authorization URL |
| POST | `/wecom/sync/users` | Yes | Sync WeCom users |
| POST | `/wecom/sync/departments` | Yes | Sync WeCom departments |
| POST | `/wecom/notify/approval` | Yes | Send approval notification |
| POST | `/wecom/notify/batch` | Yes | Send batch message |

## System

| Method | Endpoint | Permissions | Description |
|--------|----------|-------------|-------------|
| GET | `/system/dicts/groups` | `system:config:read` | All dict groups |
| GET | `/system/dicts/:groupCode` | `system:config:read` | Dict by group |
| POST | `/system/dicts` | `system:config:create` | Create dict entry |
| PUT | `/system/dicts/:id` | `system:config:update` | Update dict entry |
| DELETE | `/system/dicts/:id` | `system:config:delete` | Delete dict entry |
| GET | `/system/configs` | `system:config:read` | List configs |
| GET | `/system/configs/:key` | `system:config:read` | Get config |
| PUT | `/system/configs/:key` | `system:config:update` | Set config |
| GET | `/audit-logs` | `audit:read` | Query audit logs |

---

## API Response Format

All endpoints return a standardized response:

```json
{
  "code": 200,
  "message": "OK",
  "data": { ... },
  "timestamp": "2026-07-07T08:00:00.000Z"
}
```

**Error response**:
```json
{
  "code": 400,
  "message": "Validation failed",
  "error": "Bad Request",
  "statusCode": 400
}
```

---

## Total: 87 API Endpoints across 14 modules
