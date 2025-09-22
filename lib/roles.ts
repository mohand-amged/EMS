export enum Role {
  CEO = 'CEO',
  HR = 'HR',
  MANAGER = 'MANAGER',
  EMPLOYEE = 'EMPLOYEE'
}

export type UserRole = keyof typeof Role

export interface Permission {
  resource: string
  action: string
}

// Define role hierarchy (higher roles inherit permissions from lower roles)
const ROLE_HIERARCHY: Record<UserRole, number> = {
  EMPLOYEE: 1,
  MANAGER: 2,
  HR: 3,
  CEO: 4
}

// Define permissions for each role
const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  EMPLOYEE: [
    { resource: 'attendance', action: 'read' },
    { resource: 'attendance', action: 'create' },
    { resource: 'leave', action: 'create' },
    { resource: 'leave', action: 'read' },
    { resource: 'profile', action: 'read' },
    { resource: 'profile', action: 'update' },
    { resource: 'performance', action: 'read' }
  ],
  MANAGER: [
    { resource: 'team', action: 'read' },
    { resource: 'team', action: 'manage' },
    { resource: 'leave', action: 'approve' },
    { resource: 'leave', action: 'reject' },
    { resource: 'performance', action: 'create' },
    { resource: 'performance', action: 'update' },
    { resource: 'attendance', action: 'read_team' }
  ],
  HR: [
    { resource: 'employees', action: 'create' },
    { resource: 'employees', action: 'read' },
    { resource: 'employees', action: 'update' },
    { resource: 'employees', action: 'delete' },
    { resource: 'users', action: 'create' },
    { resource: 'users', action: 'read' },
    { resource: 'users', action: 'update' },
    { resource: 'users', action: 'deactivate' },
    { resource: 'leave', action: 'read_all' },
    { resource: 'attendance', action: 'read_all' },
    { resource: 'reports', action: 'generate' }
  ],
  CEO: [
    { resource: 'system', action: 'admin' },
    { resource: 'reports', action: 'read_all' },
    { resource: 'analytics', action: 'read' },
    { resource: 'company', action: 'manage' }
  ]
}

/**
 * Get all permissions for a role including inherited permissions
 */
export function getRolePermissions(role: UserRole): Permission[] {
  const permissions: Permission[] = []
  const roleLevel = ROLE_HIERARCHY[role]

  // Add permissions from current role and all lower roles
  Object.entries(ROLE_HIERARCHY).forEach(([roleName, level]) => {
    if (level <= roleLevel) {
      permissions.push(...ROLE_PERMISSIONS[roleName as UserRole])
    }
  })

  return permissions
}

/**
 * Check if a role has a specific permission
 */
export function hasPermission(
  userRole: UserRole,
  resource: string,
  action: string
): boolean {
  const permissions = getRolePermissions(userRole)
  return permissions.some(
    (permission) =>
      permission.resource === resource && permission.action === action
  )
}

/**
 * Check if a role has higher or equal authority than another role
 */
export function hasRoleAuthority(
  userRole: UserRole,
  targetRole: UserRole
): boolean {
  return ROLE_HIERARCHY[userRole] >= ROLE_HIERARCHY[targetRole]
}

/**
 * Get roles that a user can manage (lower hierarchy roles)
 */
export function getManageableRoles(userRole: UserRole): UserRole[] {
  const userLevel = ROLE_HIERARCHY[userRole]
  return Object.entries(ROLE_HIERARCHY)
    .filter(([_, level]) => level < userLevel)
    .map(([role, _]) => role as UserRole)
}

/**
 * Check if user can access a specific dashboard
 */
export function canAccessDashboard(
  userRole: UserRole,
  dashboardRole: string
): boolean {
  const normalizedDashboardRole = dashboardRole.toUpperCase() as UserRole
  return userRole === normalizedDashboardRole || 
         hasRoleAuthority(userRole, normalizedDashboardRole)
}

/**
 * Get default redirect path based on user role
 */
export function getDefaultDashboardPath(role: UserRole): string {
  switch (role) {
    case Role.CEO:
      return '/ceo'
    case Role.HR:
      return '/hr'
    case Role.MANAGER:
      return '/manager'
    case Role.EMPLOYEE:
      return '/employee'
    default:
      return '/employee'
  }
}

/**
 * Role-based middleware helper
 */
export function requireRole(allowedRoles: UserRole[]) {
  return (userRole: UserRole): boolean => {
    return allowedRoles.includes(userRole)
  }
}

/**
 * Permission-based middleware helper
 */
export function requirePermission(resource: string, action: string) {
  return (userRole: UserRole): boolean => {
    return hasPermission(userRole, resource, action)
  }
}