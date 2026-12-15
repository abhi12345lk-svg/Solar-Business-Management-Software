import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { UserRole } from '@ins-solar/shared';
import { AdminDashboard } from '../components/dashboard/AdminDashboard.js';
import { CustomersPage } from '../pages/CustomersPage.js';
import { ProtectedRoute } from '../components/common/ProtectedRoute.js';

const mockApiClient = vi.fn();
vi.mock('../lib/api.js', () => ({
  apiClient: (...args: any[]) => mockApiClient(...args)
}));

let mockRole = UserRole.SUPERADMIN;
let mockPermissions: string[] = ['employee:manage', 'customer:read', 'customer:create'];

vi.mock('../context/AuthContext.js', () => ({
  useAuth: () => ({
    user: {
      userId: 'u-1',
      email: 'test@inssolar.com',
      role: mockRole,
      permissions: mockPermissions
    },
    isAuthenticated: true,
    loading: false,
    hasPermission: (p: string) => mockPermissions.includes(p),
    login: vi.fn(),
    logout: vi.fn()
  })
}));

describe('Phase 11 Audit Defect Regression Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRole = UserRole.SUPERADMIN;
    mockPermissions = ['employee:manage', 'customer:read', 'customer:create'];
  });

  it('blocks SALES_EXECUTIVE from /employees when route requires employee:manage', () => {
    mockRole = UserRole.SALES_EXECUTIVE;
    mockPermissions = ['employee:read', 'lead:read'];

    render(
      <MemoryRouter initialEntries={['/employees']}>
        <Routes>
          <Route
            path="/employees"
            element={
              <ProtectedRoute requiredPermission="employee:manage">
                <div>Employee Directory Secret</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.queryByText('Employee Directory Secret')).not.toBeInTheDocument();
    expect(screen.getByText(/Access Denied/i)).toBeInTheDocument();
  });

  it('AdminDashboard renders live fetched KPI counts instead of hardcoded static values or * 0', async () => {
    mockApiClient.mockImplementation(async (url: string) => {
      if (url.startsWith('/surveys')) return [{ _id: 's1' }, { _id: 's2' }];
      if (url.startsWith('/quotations')) return [{ _id: 'q1' }, { _id: 'q2' }, { _id: 'q3' }];
      if (url.startsWith('/vendors')) return [{ _id: 'v1' }, { _id: 'v2' }, { _id: 'v3' }, { _id: 'v4' }, { _id: 'v5' }];
      if (url.startsWith('/expenses')) return [{ _id: 'e1' }];
      if (url.startsWith('/employees')) return [{ _id: 'emp1' }, { _id: 'emp2' }];
      if (url.startsWith('/subsidies')) return [{ _id: 'sub1' }];
      if (url.startsWith('/inventory/balances')) return [{ _id: 'inv1' }, { _id: 'inv2' }, { _id: 'inv3' }, { _id: 'inv4' }];
      if (url.startsWith('/documents')) return { pagination: { total: 7 } };
      if (url.startsWith('/payments')) {
        return {
          items: [
            { _id: 'pay1', status: 'VERIFIED' },
            { _id: 'pay2', status: 'VERIFIED' },
            { _id: 'pay3', status: 'VERIFIED' },
            { _id: 'pay4', status: 'VERIFIED' }
          ]
        };
      }
      if (url.startsWith('/projects')) {
        return {
          projects: [
            { _id: 'p1', status: 'IN_PROGRESS', currentStage: 'STAGE_1_DESIGN_APPROVAL', workflowStep: 2 },
            { _id: 'p2', status: 'IN_PROGRESS', currentStage: 'STAGE_3_SITE_INSTALLATION', workflowStep: 5 },
            { _id: 'p3', status: 'COMPLETED', currentStage: 'STAGE_5_HANDOVER_COMMISSIONING', workflowStep: 1 },
            { _id: 'p4', status: 'CANCELLED', currentStage: 'STAGE_2_MATERIAL_DISPATCH', workflowStep: 3 }
          ]
        };
      }
      if (url.startsWith('/leads')) {
        return [
          { _id: 'l1', status: 'QUOTED' },
          { _id: 'l2', status: 'CONVERTED' },
          { _id: 'l3', status: 'LOST' }
        ];
      }
      if (url.startsWith('/goods-receipts')) return [{ _id: 'grn1' }, { _id: 'grn2' }];
      return [];
    });

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <AdminDashboard dateRange="ALL" />
        </MemoryRouter>
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Site Surveys').previousSibling?.textContent).toBe('2');
      expect(screen.getByText('Quotations').previousSibling?.textContent).toBe('3');
      expect(screen.getByText('Vendors').previousSibling?.textContent).toBe('5');
      expect(screen.getByText('Inventory SKUs').previousSibling?.textContent).toBe('4');
      expect(screen.getByText('Expenses').previousSibling?.textContent).toBe('1');
      expect(screen.getByText('Employees').previousSibling?.textContent).toBe('2');
      expect(screen.getByText('Active Leads').previousSibling?.textContent).toBe('1');
      expect(screen.getByText('2. First Payment').previousSibling?.textContent).toBe('1');
      expect(screen.getByText('5. Document Prepare').previousSibling?.textContent).toBe('1');
      expect(screen.getByText('7. Final Payment').previousSibling?.textContent).toBe('0');
      expect(screen.getByText('8. Handover & Subsidy').previousSibling?.textContent).toBe('1');
      expect(screen.getByText('Payments').previousSibling?.textContent).toBe('4');
      expect(screen.getByText('Documents').previousSibling?.textContent).toBe('7');
      expect(screen.getByText('Goods Receipts (GRN)').previousSibling?.textContent).toBe('2');
    });
  });

  it('CustomersPage filters by bpNumber and opens detail modal on customer name click', async () => {
    mockApiClient.mockImplementation(async (url: string) => {
      if (url.startsWith('/customers?')) {
        return [
          {
            id: 'c1',
            customerCode: 'CUST-2026-00001',
            name: 'Abhishek Thakur',
            primaryPhone: '+919999900001',
            type: 'INDIVIDUAL',
            status: 'ACTIVE',
            bpNumber: 'BP-998877',
            createdAt: new Date().toISOString()
          }
        ];
      }
      return [];
    });

    render(
      <MemoryRouter>
        <CustomersPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Abhishek Thakur')).toBeInTheDocument();
    });

    const searchInput = screen.getByPlaceholderText(/Search/i);
    fireEvent.change(searchInput, { target: { value: 'BP-998877' } });
    expect(screen.getByText('Abhishek Thakur')).toBeInTheDocument();

    fireEvent.change(searchInput, { target: { value: 'NO-MATCH-BP' } });
    expect(screen.queryByText('Abhishek Thakur')).not.toBeInTheDocument();

    fireEvent.change(searchInput, { target: { value: 'BP-998877' } });
    fireEvent.click(screen.getByText('Abhishek Thakur'));
    await waitFor(() => {
      expect(screen.getAllByText('CUST-2026-00001').length).toBeGreaterThan(1);
    });
  });
});
