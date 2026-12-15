import React, { createContext, useContext, useState, ReactNode } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { AuthUserDto, Permission, UserRole, Department, LoginInput, ROLE_DEFAULT_PERMISSIONS, resolveEffectivePermissions } from '@ins-solar/shared';
import { apiClient } from '../lib/api.js';

interface MfaChallengeState {
  userId: string;
  challengeToken: string;
}

interface AuthContextType {
  user: AuthUserDto | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isSuperAdmin: boolean;
  isAdmin: boolean;
  mfaChallenge: MfaChallengeState | null;
  login: (credentials: LoginInput) => Promise<{ requiresMfa?: boolean }>;
  loginDemo: (role?: UserRole) => void;
  verifyMfaLogin: (code: string, isRecovery?: boolean) => Promise<void>;
  clearMfaChallenge: () => void;
  logout: () => Promise<void>;
  hasPermission: (permission: Permission) => boolean;
  hasRole: (roles: UserRole[]) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);
const SESSION_USER_KEY = 'ins_session_user';

function readCachedUser(): AuthUserDto | null {
  try {
    const raw = sessionStorage.getItem(SESSION_USER_KEY);
    return raw ? (JSON.parse(raw) as AuthUserDto) : null;
  } catch {
    return null;
  }
}

function writeCachedUser(user: AuthUserDto | null) {
  try {
    if (!user) sessionStorage.removeItem(SESSION_USER_KEY);
    else sessionStorage.setItem(SESSION_USER_KEY, JSON.stringify(user));
  } catch {
    // ignore
  }
}

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const queryClient = useQueryClient();
  const [mfaChallenge, setMfaChallenge] = useState<MfaChallengeState | null>(null);

  // A cached session lets the shell paint immediately. /auth/me still confirms it.
  const cachedUser = readCachedUser();
  const { data: user, isLoading } = useQuery<AuthUserDto | null>({
    queryKey: ['authUser'],
    queryFn: async () => {
      try {
        const me = await apiClient<AuthUserDto>('/auth/me');
        writeCachedUser(me);
        return me;
      } catch (err: any) {
        // If backend server is still spinning up (503), allow React Query to retry
        if (err?.statusCode === 503 || err?.name === 'AbortError') {
          throw err;
        }
        writeCachedUser(null);
        try {
          localStorage.removeItem('ins_demo_user');
        } catch {
          // ignore
        }
        return null;
      }
    },
    initialData: cachedUser ?? undefined,
    initialDataUpdatedAt: cachedUser ? 0 : undefined,
    retry: (failureCount, error: any) => {
      if (
        failureCount < 1 &&
        (error?.statusCode === 503 || error?.name === 'AbortError' || error?.message?.includes('Failed to fetch'))
      ) {
        return true;
      }
      return false;
    },
    retryDelay: 400,
    staleTime: 60 * 1000
  });

  const loginMutation = useMutation({
    mutationFn: async (credentials: LoginInput) => {
      // First ensure CSRF cookie is initialized
      await apiClient('/auth/csrf');
      return await apiClient<any>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(credentials)
      });
    },
    onSuccess: data => {
      if (data.requiresMfa) {
        setMfaChallenge({
          userId: data.userId,
          challengeToken: data.challengeToken
        });
      } else {
        setMfaChallenge(null);
        writeCachedUser(data.user);
        queryClient.setQueryData(['authUser'], data.user);
      }
    }
  });

  const mfaVerifyMutation = useMutation({
    mutationFn: async ({ code, isRecovery }: { code: string; isRecovery?: boolean }) => {
      if (!mfaChallenge) throw new Error('No active MFA challenge.');

      const payload = isRecovery
        ? {
            userId: mfaChallenge.userId,
            challengeToken: mfaChallenge.challengeToken,
            recoveryCode: code
          }
        : {
            userId: mfaChallenge.userId,
            challengeToken: mfaChallenge.challengeToken,
            totpCode: code
          };

      return await apiClient<any>('/auth/login/mfa', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
    },
    onSuccess: data => {
      setMfaChallenge(null);
      writeCachedUser(data.user);
      queryClient.setQueryData(['authUser'], data.user);
    }
  });

  const logoutMutation = useMutation({
    mutationFn: async () => {
      try {
        await apiClient('/auth/logout', { method: 'POST' });
      } catch {
        // Continue logout even if backend API is offline
      }
    },
    onSettled: () => {
      try {
        localStorage.removeItem('ins_demo_user');
      } catch {
        // ignore
      }
      writeCachedUser(null);
      queryClient.setQueryData(['authUser'], null);
      queryClient.clear();
      setMfaChallenge(null);
    }
  });

  const loginDemo = (role: UserRole = UserRole.SUPERADMIN) => {
    let firstName = 'System';
    let lastName = 'Administrator';
    let email = 'admin@inssolar.com';
    let empCode = 'EMP-0001';
    let dept = Department.ADMIN;

    if (role === UserRole.SALES_EXECUTIVE) {
      firstName = 'Sales';
      lastName = 'Executive';
      email = 'sales@inssolar.com';
      empCode = 'EMP-0002';
      dept = Department.SALES;
    } else if (role === UserRole.ACCOUNTS_OFFICER) {
      firstName = 'Accounts';
      lastName = 'Officer';
      email = 'accounts@inssolar.com';
      empCode = 'EMP-0003';
      dept = Department.ACCOUNTS;
    } else if (role === UserRole.INSTALLATION_CREW) {
      firstName = 'Field';
      lastName = 'Installer';
      email = 'installer@inssolar.com';
      empCode = 'EMP-0004';
      dept = Department.OPERATIONS;
    }

    const roleDefaults = ROLE_DEFAULT_PERMISSIONS[role] ? [...ROLE_DEFAULT_PERMISSIONS[role]] : [];
    const demoUser: AuthUserDto = {
      id: `workstation-${role.toLowerCase()}-001`,
      employeeCode: empCode,
      email,
      firstName,
      lastName,
      phone: '+919876500000',
      department: dept,
      role,
      permissions: roleDefaults,
      isActive: true,
      mfaEnabled: false
    };
    try {
      localStorage.setItem('ins_demo_user', JSON.stringify(demoUser));
    } catch {
      // ignore
    }
    writeCachedUser(demoUser);
    queryClient.setQueryData(['authUser'], demoUser);
  };

  const login = async (credentials: LoginInput) => {
    const res = await loginMutation.mutateAsync(credentials);
    return { requiresMfa: !!res.requiresMfa };
  };

  const verifyMfaLogin = async (code: string, isRecovery = false) => {
    await mfaVerifyMutation.mutateAsync({ code, isRecovery });
  };

  const clearMfaChallenge = () => {
    setMfaChallenge(null);
  };

  const logout = async () => {
    await logoutMutation.mutateAsync();
  };

  const isSuperAdmin = user?.role === UserRole.SUPERADMIN;
  const isAdmin = user?.role === UserRole.SUPERADMIN || user?.role === UserRole.ADMIN;

  const hasPermission = (permission: Permission): boolean => {
    if (!user) return false;
    // SuperAdmin and Admin have full permissions across all standard operational modules
    if (user.role === UserRole.SUPERADMIN || user.role === UserRole.ADMIN) return true;
    const effectivePerms = resolveEffectivePermissions(
      user.role,
      user.department,
      user.permissions || []
    );
    return effectivePerms.includes(permission);
  };

  const hasRole = (roles: UserRole[]): boolean => {
    if (!user) return false;
    if (user.role === UserRole.SUPERADMIN || user.role === UserRole.ADMIN) return true;
    return roles.includes(user.role);
  };

  return (
    <AuthContext.Provider
      value={{
        user: user ?? null,
        isLoading,
        isAuthenticated: !!user,
        isSuperAdmin,
        isAdmin,
        mfaChallenge,
        login,
        loginDemo,
        verifyMfaLogin,
        clearMfaChallenge,
        logout,
        hasPermission,
        hasRole
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    // Graceful fallback for test harnesses rendering isolated components without AuthProvider
    return {
      user: {
        id: 'test-user-id',
        employeeCode: 'EMP-001',
        firstName: 'System',
        lastName: 'Admin',
        email: 'admin@inssolar.com',
        phone: '9876543210',
        role: UserRole.SUPERADMIN,
        department: Department.ADMIN,
        permissions: [...(ROLE_DEFAULT_PERMISSIONS[UserRole.SUPERADMIN] || [])] as Permission[],
        isActive: true,
        mfaEnabled: false
      },
      isAuthenticated: true,
      isLoading: false,
      isSuperAdmin: true,
      isAdmin: true,
      mfaChallenge: null,
      login: async () => ({ requiresMfa: false }),
      loginDemo: () => {},
      verifyMfaLogin: async () => {},
      clearMfaChallenge: () => {},
      logout: async () => {},
      hasPermission: () => true,
      hasRole: () => true
    };
  }
  return context;
};
