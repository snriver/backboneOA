/** Standard API response wrapper */
export interface ApiResponse<T = any> {
  code: number;
  message: string;
  data: T;
  timestamp: string;
}

/** Paginated list response */
export interface PaginatedData<T = any> {
  list: T[];
  total: number;
  page: number;
  pageSize: number;
}

/** Login request */
export interface LoginRequest {
  username: string;
  password: string;
}

/** Login response */
export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: string;
  user: UserInfo;
}

/** User profile */
export interface UserInfo {
  id: string;
  username: string;
  email: string | null;
  phone: string | null;
  realName: string | null;
  avatar: string | null;
  status: number;
  isSuperAdmin: boolean;
  permissions: string[];
  roles: RoleBrief[];
  lastLoginAt?: string;
  createdAt?: string;
}

export interface RoleBrief {
  id: string;
  name: string;
  code: string;
}
