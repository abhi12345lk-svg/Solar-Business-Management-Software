import { UserRole, Department, PanelType } from './enums.js';

/**
 * Granular permissions supported in the INS Solar system.
 */
export const ALL_PERMISSIONS = [
  // User & Identity
  'user:create',
  'user:read',
  'user:update',
  'user:deactivate',
  'user:roles_assign',
  'user:mfa_manage',

  // Leads & CRM
  'lead:create',
  'lead:read',
  'lead:update',
  'lead:delete',
  'lead:assign',
  'lead:convert',

  // Customer Management
  'customer:create',
  'customer:read',
  'customer:update',

  // Site Surveys
  'survey:create',
  'survey:read',
  'survey:update',
  'survey:upload_photos',

  // Quotations & Design
  'design:create',
  'design:read',
  'design:update',
  'quote:create',
  'quote:read',
  'quote:update',
  'quote:discount_approve',
  'quote:delete',

  // Orders
  'order:create',
  'order:read',
  'order:confirm',
  'order:cancel',

  // Projects & Field Ops
  'project:create',
  'project:read',
  'project:update',
  'project:stage_advance',
  'project:milestone_manage',
  'project:task_manage',
  'dispatch:create',
  'dispatch:read',
  'dispatch:cancel',
  'checklist:template_manage',
  'checklist:read',
  'checklist:update',
  'evidence:upload',
  'evidence:read',

  // Net Metering & Subsidy
  'net_metering:create',
  'net_metering:read',
  'net_metering:update',
  'subsidy:create',
  'subsidy:read',
  'subsidy:update',
  'subsidy:disburse',

  // Product Catalog
  'catalog:read',
  'catalog:create',
  'catalog:update',
  'catalog:deactivate',

  // Inventory & Warehouse
  'inv:read',
  'inv:receive',
  'inv:issue',
  'inv:reserve',
  'inv:return',
  'inv:adjust',
  'inv:transfer',
  'warehouse:read',
  'warehouse:manage',

  // Accounts & Finance
  'account:invoice_create',
  'account:invoice_read',
  'account:payment_record',
  'account:expense_approve',
  'account:po_approve',
  'payment:create',
  'payment:read',
  'payment:verify',
  'payment:allocate',
  'payment:reverse',
  'payment:receipt_read',

  // Expense Management
  'expense:create',
  'expense:read',
  'expense:approve',
  'expense:pay',
  'expense:cancel',

  // Project Budget & Costing
  'project:budget_create',
  'project:budget_approve',
  'project:cost_read',

  // Procurement & Vendor Management
  'vendor:create',
  'vendor:read',
  'vendor:update',
  'vendor:deactivate',
  'po:create',
  'po:read',
  'po:update',
  'po:approve',
  'po:cancel',
  'grn:create',
  'grn:read',
  'vendor_invoice:create',
  'vendor_invoice:read',
  'vendor_invoice:update',

  // Service, Warranty & AMC
  'service:ticket_create',
  'service:ticket_read',
  'service:ticket_resolve',
  'service:amc_manage',
  'service:visit_schedule',
  'service:visit_execute',
  'warranty:read',
  'warranty:claim_create',
  'warranty:claim_decide',

  // Security & Audit
  'audit:read',

  // Settings & Masters
  'settings:read',
  'settings:manage',

  // Notifications
  'notification:read',
  'notification:manage',

  // Employee & Team Management (Module 24)
  'employee:read',
  'employee:manage',
  'team:read',
  'team:manage',

  // Unified Task Management (Module 25)
  'task:read',
  'task:create',
  'task:update',
  'task:assign',
  'task:delete',

  // Document Management (Module 26)
  'document:read',
  'document:upload',
  'document:review',
  'document:archive',
  'document:delete',

  // Installer Panel & Installation Management (Module 27)
  'installation:create',
  'installation:read',
  'installation:update',
  'installation:submit',
  'installation:approve',
  'installation:assign',
  'installation:delete'
] as const;

export type Permission = (typeof ALL_PERMISSIONS)[number];

/**
 * Baseline default permissions assigned to each role.
 */
export const ROLE_DEFAULT_PERMISSIONS: Record<UserRole, readonly Permission[]> = {
  [UserRole.SUPERADMIN]: ALL_PERMISSIONS,
  [UserRole.ADMIN]: ALL_PERMISSIONS.filter(p => p !== 'user:roles_assign'),
  [UserRole.DEPARTMENT_HEAD]: [
    'user:read',
    'lead:create',
    'lead:read',
    'lead:update',
    'lead:assign',
    'lead:convert',
    'customer:create',
    'customer:read',
    'customer:update',
    'survey:create',
    'survey:read',
    'survey:update',
    'survey:upload_photos',
    'design:create',
    'design:read',
    'design:update',
    'quote:create',
    'quote:read',
    'quote:update',
    'quote:discount_approve',
    'order:create',
    'order:read',
    'order:confirm',
    'order:cancel',
    'project:create',
    'project:read',
    'project:update',
    'project:stage_advance',
    'project:milestone_manage',
    'project:task_manage',
    'dispatch:create',
    'dispatch:read',
    'dispatch:cancel',
    'checklist:template_manage',
    'checklist:read',
    'checklist:update',
    'evidence:upload',
    'evidence:read',
    'catalog:read',
    'catalog:create',
    'catalog:update',
    'catalog:deactivate',
    'inv:read',
    'inv:receive',
    'inv:issue',
    'inv:reserve',
    'inv:return',
    'inv:adjust',
    'inv:transfer',
    'warehouse:read',
    'warehouse:manage',
    'account:invoice_read',
    'account:payment_record',
    'payment:create',
    'payment:read',
    'payment:verify',
    'payment:allocate',
    'payment:reverse',
    'payment:receipt_read',
    'service:ticket_create',
    'service:ticket_read',
    'service:ticket_resolve',
    'service:amc_manage',
    'service:visit_schedule',
    'service:visit_execute',
    'warranty:read',
    'warranty:claim_create',
    'warranty:claim_decide',
    'settings:read',
    'vendor:create',
    'vendor:create',
    'vendor:read',
    'vendor:update',
    'vendor:deactivate',
    'po:create',
    'po:read',
    'po:update',
    'po:approve',
    'po:cancel',
    'grn:create',
    'grn:read',
    'vendor_invoice:create',
    'vendor_invoice:read',
    'vendor_invoice:update',
    'net_metering:create',
    'net_metering:read',
    'net_metering:update',
    'subsidy:create',
    'subsidy:read',
    'subsidy:update',
    'subsidy:disburse',
    'expense:create',
    'expense:read',
    'expense:approve',
    'expense:pay',
    'expense:cancel',
    'project:budget_create',
    'project:budget_approve',
    'project:cost_read',
    'notification:read',
    'notification:manage',
    'employee:read',
    'employee:manage',
    'team:read',
    'team:manage',
    'task:read',
    'task:create',
    'task:update',
    'task:assign',
    'task:delete',
    'document:read',
    'document:upload',
    'document:review',
    'document:archive'
  ],
  [UserRole.SALES_EXECUTIVE]: [
    'lead:create',
    'lead:read',
    'lead:update',
    'lead:convert',
    'customer:create',
    'customer:read',
    'customer:update',
    'survey:read',
    'design:create',
    'design:read',
    'design:update',
    'quote:create',
    'quote:read',
    'quote:update',
    'order:create',
    'order:read',
    'order:cancel',
    'project:read',
    'installation:read',
    'catalog:read',
    'warehouse:read',
    'vendor:read',
    'po:read',
    'grn:read',
    'inv:read',
    'payment:read',
    'account:invoice_read',
    'vendor_invoice:read',
    'net_metering:read',
    'subsidy:create',
    'subsidy:read',
    'expense:create',
    'expense:read',
    'notification:read',
    'task:read',
    'task:create',
    'task:update',
    'task:assign',
    'task:delete',
    'employee:read',
    'team:read',
    'document:read',
    'document:upload'
  ],
  [UserRole.EXECUTIVE]: [
    'lead:create',
    'lead:read',
    'lead:update',
    'lead:convert',
    'customer:create',
    'customer:read',
    'customer:update',
    'quote:create',
    'quote:read',
    'quote:update',
    'order:create',
    'order:read',
    'order:confirm',
    'order:cancel',
    'notification:read',
    'document:read',
    'document:upload'
  ],
  [UserRole.SURVEYOR]: [
    'survey:create',
    'survey:read',
    'survey:update',
    'survey:upload_photos',
    'customer:read',
    'lead:read',
    'notification:read',
    'document:read',
    'document:upload'
  ],
  [UserRole.INSTALLATION_CREW]: [
    'order:read',
    'project:read',
    'project:update',
    'project:milestone_manage',
    'project:task_manage',
    'dispatch:read',
    'checklist:read',
    'checklist:update',
    'evidence:upload',
    'evidence:read',
    'customer:read',
    'inv:read',
    'net_metering:read',
    'notification:read',
    'task:read',
    'task:create',
    'task:update',
    'task:assign',
    'employee:read',
    'team:read',
    'document:read',
    'document:upload',
    'installation:create',
    'installation:read',
    'installation:update',
    'installation:submit',
    'service:ticket_create',
    'service:ticket_read',
    'service:visit_schedule',
    'service:visit_execute',
    'warranty:read'
  ],
  [UserRole.ACCOUNTS_OFFICER]: [
    'account:invoice_create',
    'account:invoice_read',
    'account:payment_record',
    'account:expense_approve',
    'account:po_approve',
    'po:approve',
    'payment:create',
    'payment:read',
    'payment:verify',
    'payment:allocate',
    'payment:reverse',
    'payment:receipt_read',
    'po:read',
    'vendor:read',
    'grn:read',
    'vendor_invoice:create',
    'vendor_invoice:read',
    'vendor_invoice:update',
    'order:read',
    'customer:read',
    'quote:read',
    'inv:read',
    'project:read',
    'subsidy:create',
    'subsidy:read',
    'subsidy:update',
    'subsidy:disburse',
    'expense:create',
    'expense:read',
    'expense:approve',
    'expense:pay',
    'expense:cancel',
    'project:budget_create',
    'project:budget_approve',
    'project:cost_read',
    'notification:read',
    'task:read',
    'task:create',
    'task:update',
    'task:assign',
    'employee:read',
    'team:read',
    'document:read',
    'document:upload'
  ],
  [UserRole.SERVICE_TECHNICIAN]: [
    'service:ticket_create',
    'service:ticket_read',
    'service:ticket_resolve',
    'service:amc_manage',
    'service:visit_schedule',
    'service:visit_execute',
    'warranty:read',
    'warranty:claim_create',
    'customer:read',
    'notification:read',
    'task:read',
    'task:create',
    'task:update',
    'task:assign',
    'employee:read',
    'team:read',
    'document:read',
    'document:upload'
  ],
  [UserRole.TECHNICIAN]: [
    'service:ticket_create',
    'service:ticket_read',
    'service:ticket_resolve',
    'service:visit_schedule',
    'service:visit_execute',
    'warranty:read',
    'customer:read',
    'notification:read',
    'document:read',
    'document:upload'
  ],
  [UserRole.CUSTOMER]: []
};

/**
 * Departmental baseline permissions layered alongside role permissions so dedicated
 * Inventory/Procurement and Liaison staff receive domain permissions cleanly without
 * over-granting commercial Sales Executives.
 */
export const DEPARTMENT_DEFAULT_PERMISSIONS: Partial<Record<Department, readonly Permission[]>> = {
  [Department.INVENTORY]: [
    'catalog:read',
    'catalog:create',
    'catalog:update',
    'inv:read',
    'inv:receive',
    'inv:issue',
    'inv:reserve',
    'inv:return',
    'inv:transfer',
    'warehouse:read',
    'vendor:read',
    'vendor:create',
    'vendor:update',
    'po:read',
    'po:create',
    'po:update',
    'po:cancel',
    'grn:create',
    'grn:read',
    'dispatch:create',
    'dispatch:read',
    'dispatch:cancel',
    'project:read',
    'order:read',
    'checklist:read'
  ]
};

/**
 * Computes effective permissions from role defaults + department defaults + user overrides.
 */
export function resolveEffectivePermissions(
  role: UserRole,
  department?: Department,
  customPermissions: readonly Permission[] = []
): Permission[] {
  const roleDefaults = ROLE_DEFAULT_PERMISSIONS[role] || [];
  const deptDefaults = department ? DEPARTMENT_DEFAULT_PERMISSIONS[department] || [] : [];
  return Array.from(new Set<Permission>([...roleDefaults, ...deptDefaults, ...customPermissions]));
}

/**
 * Roles that mandate Multi-Factor Authentication.
 */
export const PRIVILEGED_ROLES: readonly UserRole[] = [
  UserRole.SUPERADMIN,
  UserRole.ADMIN,
  UserRole.ACCOUNTS_OFFICER
];

export interface AuthUserDto {
  id: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  department: Department;
  role: UserRole;
  permissions: Permission[];
  isActive: boolean;
  mfaEnabled: boolean;
  requiresMfa?: boolean;
}

export interface CustomerUserDto {
  id: string;
  customerId: string;
  customerCode?: string;
  name: string;
  email?: string;
  phone?: string;
  type?: string;
}

export interface SessionUserPayload {
  userId: string;
  employeeCode: string;
  email: string;
  role: UserRole;
  department: Department;
  mfaVerified: boolean;
  sessionVersion: number;
}

export interface SessionCustomerPayload {
  customerIdentityId: string;
  customerId: string;
  phone?: string;
  email?: string;
}

export interface CsrfTokenResponse {
  csrfToken: string;
}

/**
 * Resolves the primary internal panel for a user role.
 */
export function getDefaultPanelForRole(role: UserRole, department?: Department): PanelType {
  if (role === UserRole.SUPERADMIN || role === UserRole.ADMIN) {
    return PanelType.ADMIN;
  }
  if (department === Department.INVENTORY) {
    return PanelType.ADMIN;
  }
  if (role === UserRole.INSTALLATION_CREW) {
    return PanelType.INSTALLER;
  }
  if (role === UserRole.ACCOUNTS_OFFICER || department === Department.ACCOUNTS) {
    return PanelType.ACCOUNTS;
  }
  if (
    role === UserRole.SALES_EXECUTIVE ||
    role === UserRole.SURVEYOR ||
    role === UserRole.EXECUTIVE ||
    department === Department.SALES
  ) {
    return PanelType.SALES;
  }
  return PanelType.ADMIN;
}

/**
 * Checks whether a given role is allowed to access a specific panel.
 */
export function isRoleAllowedInPanel(
  role: UserRole,
  targetPanel: PanelType,
  department?: Department
): boolean {
  if (role === UserRole.SUPERADMIN || role === UserRole.ADMIN) {
    return true; // Admins have company-wide access to all panels
  }
  if (targetPanel === PanelType.INSTALLER) {
    return (
      role === UserRole.INSTALLATION_CREW ||
      role === UserRole.TECHNICIAN ||
      department === Department.OPERATIONS
    );
  }
  if (targetPanel === PanelType.SALES) {
    return (
      role === UserRole.SALES_EXECUTIVE ||
      role === UserRole.SURVEYOR ||
      role === UserRole.EXECUTIVE ||
      department === Department.SALES
    );
  }
  if (targetPanel === PanelType.ACCOUNTS) {
    return role === UserRole.ACCOUNTS_OFFICER || department === Department.ACCOUNTS;
  }
  if (targetPanel === PanelType.ADMIN) {
    return (
      role === UserRole.DEPARTMENT_HEAD ||
      role === UserRole.SERVICE_TECHNICIAN ||
      role === UserRole.TECHNICIAN ||
      department === Department.INVENTORY
    );
  }
  return false;
}
