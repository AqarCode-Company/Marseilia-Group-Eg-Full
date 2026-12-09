export interface AuthUser {
  id: number;
  fullName: string;
  email: string;
  roles: string[];
  permissions: string[];
  mustChangePassword: boolean;
  agentId: number | null;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  fullName: string;
  email: string;
  phone: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  expiresIn: number;
  user: AuthUser;
}

export type AuthStatus = 'unknown' | 'authenticated' | 'anonymous';

export const PERMISSIONS = {
  propertiesRead: 'properties.read',
  propertiesWrite: 'properties.write',
  propertiesPublish: 'properties.publish',
  leadsRead: 'leads.read',
  leadsWrite: 'leads.write',
  leadsAssign: 'leads.assign',
  dealsWrite: 'deals.write',
  reportsRead: 'reports.read',
  settingsManage: 'settings.manage',
  usersManage: 'users.manage',
  auditRead: 'audit.read',
} as const;
