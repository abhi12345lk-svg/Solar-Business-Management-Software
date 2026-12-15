import React, { Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.js';
import { AppLayout } from './components/layout/AppLayout.js';
import { LoginPage } from './pages/LoginPage.js';
import { NotFoundPage } from './pages/NotFoundPage.js';
import { ProtectedRoute } from './components/common/ProtectedRoute.js';
import { LoadingSpinner } from './components/common/LoadingSpinner.js';

const DashboardPage = React.lazy(() => import('./pages/DashboardPage.js').then(m => ({ default: m.DashboardPage })));
const HealthStatusPage = React.lazy(() => import('./pages/HealthStatusPage.js').then(m => ({ default: m.HealthStatusPage })));
const LeadsPage = React.lazy(() => import('./pages/LeadsPage.js').then(m => ({ default: m.LeadsPage })));
const LeadDetailPage = React.lazy(() => import('./pages/LeadDetailPage.js').then(m => ({ default: m.LeadDetailPage })));
const SurveysPage = React.lazy(() => import('./pages/SurveysPage.js').then(m => ({ default: m.SurveysPage })));
const CustomersPage = React.lazy(() => import('./pages/CustomersPage.js').then(m => ({ default: m.CustomersPage })));
const QuotationsPage = React.lazy(() => import('./pages/QuotationsPage.js').then(m => ({ default: m.QuotationsPage })));
const QuotationDetailPage = React.lazy(() => import('./pages/QuotationDetailPage.js').then(m => ({ default: m.QuotationDetailPage })));
const OrdersPage = React.lazy(() => import('./pages/OrdersPage.js').then(m => ({ default: m.OrdersPage })));
const OrderDetailPage = React.lazy(() => import('./pages/OrderDetailPage.js').then(m => ({ default: m.OrderDetailPage })));
const ProjectsPage = React.lazy(() => import('./pages/ProjectsPage.js').then(m => ({ default: m.ProjectsPage })));
const ProjectDetailPage = React.lazy(() => import('./pages/ProjectDetailPage.js').then(m => ({ default: m.ProjectDetailPage })));
const InventoryPage = React.lazy(() => import('./pages/InventoryPage.js').then(m => ({ default: m.InventoryPage })));
const VendorsPage = React.lazy(() => import('./pages/VendorsPage.js').then(m => ({ default: m.VendorsPage })));
const PurchaseOrdersPage = React.lazy(() => import('./pages/PurchaseOrdersPage.js').then(m => ({ default: m.PurchaseOrdersPage })));
const PurchaseOrderDetailPage = React.lazy(() => import('./pages/PurchaseOrderDetailPage.js').then(m => ({ default: m.PurchaseOrderDetailPage })));
const GoodsReceiptsPage = React.lazy(() => import('./pages/GoodsReceiptsPage.js').then(m => ({ default: m.GoodsReceiptsPage })));
const VendorInvoicesPage = React.lazy(() => import('./pages/VendorInvoicesPage.js').then(m => ({ default: m.VendorInvoicesPage })));
const NetMeteringPage = React.lazy(() => import('./pages/NetMeteringPage.js').then(m => ({ default: m.NetMeteringPage })));
const SubsidyPage = React.lazy(() => import('./pages/SubsidyPage.js').then(m => ({ default: m.SubsidyPage })));
const CustomerPortalPage = React.lazy(() => import('./pages/CustomerPortalPage.js').then(m => ({ default: m.CustomerPortalPage })));
const PaymentsPage = React.lazy(() => import('./pages/PaymentsPage.js').then(m => ({ default: m.PaymentsPage })));
const CustomerInvoicesPage = React.lazy(() => import('./pages/CustomerInvoicesPage.js').then(m => ({ default: m.CustomerInvoicesPage })));
const DealAccountsPage = React.lazy(() => import('./pages/DealAccountsPage.js').then(m => ({ default: m.DealAccountsPage })));
const ExpensesPage = React.lazy(() => import('./pages/ExpensesPage.js').then(m => ({ default: m.ExpensesPage })));
const DocumentsPage = React.lazy(() => import('./pages/DocumentsPage.js').then(m => ({ default: m.DocumentsPage })));
const CreateDocumentPage = React.lazy(() => import('./pages/CreateDocumentPage.js').then(m => ({ default: m.CreateDocumentPage })));
const SitePhotosPage = React.lazy(() => import('./pages/SitePhotosPage.js').then(m => ({ default: m.SitePhotosPage })));
const EmployeesPage = React.lazy(() => import('./pages/EmployeesPage.js').then(m => ({ default: m.EmployeesPage })));
const TeamsPage = React.lazy(() => import('./pages/TeamsPage.js').then(m => ({ default: m.TeamsPage })));
const TasksPage = React.lazy(() => import('./pages/TasksPage.js').then(m => ({ default: m.TasksPage })));

const pageLoaders: Array<[string, () => Promise<unknown>]> = [
  ['/purchase-orders', () => import('./pages/PurchaseOrdersPage.js')],
  ['/customer-invoices', () => import('./pages/CustomerInvoicesPage.js')],
  ['/vendor-invoices', () => import('./pages/VendorInvoicesPage.js')],
  ['/goods-receipts', () => import('./pages/GoodsReceiptsPage.js')],
  ['/deal-accounts', () => import('./pages/DealAccountsPage.js')],
  ['/create-document', () => import('./pages/CreateDocumentPage.js')],
  ['/site-photos', () => import('./pages/SitePhotosPage.js')],
  ['/net-metering', () => import('./pages/NetMeteringPage.js')],
  ['/quotations', () => import('./pages/QuotationsPage.js')],
  ['/documents', () => import('./pages/DocumentsPage.js')],
  ['/customers', () => import('./pages/CustomersPage.js')],
  ['/inventory', () => import('./pages/InventoryPage.js')],
  ['/employees', () => import('./pages/EmployeesPage.js')],
  ['/subsidies', () => import('./pages/SubsidyPage.js')],
  ['/payments', () => import('./pages/PaymentsPage.js')],
  ['/expenses', () => import('./pages/ExpensesPage.js')],
  ['/projects', () => import('./pages/ProjectsPage.js')],
  ['/surveys', () => import('./pages/SurveysPage.js')],
  ['/vendors', () => import('./pages/VendorsPage.js')],
  ['/orders', () => import('./pages/OrdersPage.js')],
  ['/leads', () => import('./pages/LeadsPage.js')],
  ['/teams', () => import('./pages/TeamsPage.js')],
  ['/tasks', () => import('./pages/TasksPage.js')],
  ['/health', () => import('./pages/HealthStatusPage.js')],
  ['/', () => import('./pages/DashboardPage.js')]
];

function preloadCurrentPage() {
  if (typeof window === 'undefined') return;
  const path = window.location.pathname.replace(/\/$/, '') || '/';
  if (path === '/customer-portal' || path === '/portal' || path.startsWith('/customer-portal/')) {
    void import('./pages/CustomerPortalPage.js');
    return;
  }
  const match = pageLoaders.find(([prefix]) => (prefix === '/' ? path === '/' : path === prefix || path.startsWith(`${prefix}/`)));
  if (match) void match[1]();
}

preloadCurrentPage();

export const App: React.FC = () => {
  React.useEffect(() => {
    try {
      if (localStorage.getItem('solar_clean_slate_demo_v2') !== 'true') {
        const keysToRemove: string[] = [];
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (
            k &&
            (k.startsWith('solar_photos_') ||
              k === 'solar_cached_customers' ||
              k === 'solar_installer_active_customer_id' ||
              k === 'ins_demo_user')
          ) {
            keysToRemove.push(k);
          }
        }
        keysToRemove.forEach(k => localStorage.removeItem(k));
        localStorage.setItem('solar_clean_slate_demo_v2', 'true');
      }
    } catch {}
  }, []);

  return (
    <AuthProvider>
      <Routes>
        {/* Full-Screen Dedicated Authentication Routes */}
        <Route path="login" element={<LoginPage />} />
        <Route path="mfa-challenge" element={<Navigate to="/login" replace />} />

        {/* Standalone Customer Portal Routes (Customer OTP / Magic-Link Isolated) */}
        <Route
          path="customer-portal"
          element={
            <div className="min-h-screen bg-background text-foreground p-4 sm:p-6 max-w-6xl mx-auto">
              <Suspense fallback={<LoadingSpinner message="Opening page..." className="min-h-[50vh]" />}>
                <CustomerPortalPage />
              </Suspense>
            </div>
          }
        />
        <Route
          path="portal"
          element={
            <div className="min-h-screen bg-background text-foreground p-4 sm:p-6 max-w-6xl mx-auto">
              <Suspense fallback={<LoadingSpinner message="Opening page..." className="min-h-[50vh]" />}>
                <CustomerPortalPage />
              </Suspense>
            </div>
          }
        />
        <Route path="customer-portal/service" element={<Navigate to="/customer-portal" replace />} />
        <Route
          path="customer-portal/payments"
          element={
            <div className="min-h-screen bg-background text-foreground p-4 sm:p-6 max-w-6xl mx-auto">
              <Suspense fallback={<LoadingSpinner message="Opening page..." className="min-h-[50vh]" />}>
                <CustomerPortalPage defaultTab="PAYMENTS" />
              </Suspense>
            </div>
          }
        />

        {/* Main Authenticated Internal ERP Application Shell */}
        <Route path="/" element={<AppLayout />}>
          <Route
            index
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="mfa-setup"
            element={<Navigate to="/" replace />}
          />
          <Route
            path="leads"
            element={
              <ProtectedRoute requiredPermission="lead:read">
                <LeadsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="leads/:id"
            element={
              <ProtectedRoute requiredPermission="lead:read">
                <LeadDetailPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="customers"
            element={
              <ProtectedRoute requiredPermission="customer:read">
                <CustomersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="follow-ups"
            element={
              <ProtectedRoute requiredPermission="lead:read">
                <Navigate to="/leads" replace />
              </ProtectedRoute>
            }
          />
          <Route
            path="surveys"
            element={
              <ProtectedRoute requiredPermission="survey:read">
                <SurveysPage />
              </ProtectedRoute>
            }
          />
          <Route path="survey" element={<Navigate to="/surveys" replace />} />
          <Route path="solar-designs" element={<Navigate to="/quotations" replace />} />
          <Route path="solar-design" element={<Navigate to="/quotations" replace />} />
          <Route path="customer" element={<Navigate to="/customers" replace />} />
          <Route path="lead" element={<Navigate to="/leads" replace />} />
          <Route path="quotation" element={<Navigate to="/quotations" replace />} />
          <Route path="order" element={<Navigate to="/orders" replace />} />
          <Route path="project" element={<Navigate to="/projects" replace />} />
          <Route
            path="quotations"
            element={
              <ProtectedRoute requiredPermission="quote:read">
                <QuotationsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="quotations/:id"
            element={
              <ProtectedRoute requiredPermission="quote:read">
                <QuotationDetailPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="orders"
            element={
              <ProtectedRoute requiredPermission="order:read">
                <OrdersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="orders/:id"
            element={
              <ProtectedRoute requiredPermission="order:read">
                <OrderDetailPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="projects"
            element={
              <ProtectedRoute requiredPermission="project:read">
                <ProjectsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="projects/:id"
            element={
              <ProtectedRoute requiredPermission="project:read">
                <ProjectDetailPage />
              </ProtectedRoute>
            }
          />
          <Route path="installations/*" element={<Navigate to="/site-photos" replace />} />
          <Route path="installations" element={<Navigate to="/site-photos" replace />} />
          <Route path="installer" element={<Navigate to="/projects" replace />} />
          <Route path="installation" element={<Navigate to="/site-photos" replace />} />
          <Route
            path="net-metering"
            element={
              <ProtectedRoute requiredPermission="net_metering:read">
                <NetMeteringPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="subsidies"
            element={
              <ProtectedRoute requiredPermission="subsidy:read">
                <SubsidyPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="inventory"
            element={
              <ProtectedRoute requiredPermission="inv:read">
                <InventoryPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="vendors"
            element={
              <ProtectedRoute requiredPermission="vendor:read">
                <VendorsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="purchase-orders"
            element={
              <ProtectedRoute requiredPermission="po:read">
                <PurchaseOrdersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="purchase-orders/:id"
            element={
              <ProtectedRoute requiredPermission="po:read">
                <PurchaseOrderDetailPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="goods-receipts"
            element={
              <ProtectedRoute requiredPermission="grn:read">
                <GoodsReceiptsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="vendor-invoices"
            element={
              <ProtectedRoute requiredPermission="vendor_invoice:read">
                <VendorInvoicesPage />
              </ProtectedRoute>
            }
          />
          <Route path="service" element={<Navigate to="/" replace />} />
          <Route path="complaints" element={<Navigate to="/" replace />} />
          <Route path="warranties" element={<Navigate to="/" replace />} />
          <Route path="amc" element={<Navigate to="/" replace />} />
          <Route path="service-visits" element={<Navigate to="/" replace />} />
          <Route
            path="deal-accounts"
            element={
              <ProtectedRoute requiredPermission="payment:read">
                <DealAccountsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="customer-invoices"
            element={
              <ProtectedRoute requiredPermission="account:invoice_read">
                <CustomerInvoicesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="payments"
            element={
              <ProtectedRoute requiredPermission="payment:read">
                <PaymentsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="expenses"
            element={
              <ProtectedRoute requiredPermission="expense:read">
                <ExpensesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="employees"
            element={
              <ProtectedRoute requiredPermission="employee:manage">
                <EmployeesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="teams"
            element={
              <ProtectedRoute requiredPermission="team:read">
                <TeamsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="tasks"
            element={
              <ProtectedRoute requiredPermission="task:read">
                <TasksPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="create-document"
            element={
              <ProtectedRoute requiredPermission="document:upload">
                <CreateDocumentPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="site-photos"
            element={
              <ProtectedRoute requiredPermission="installation:read">
                <SitePhotosPage initialTab="photos" />
              </ProtectedRoute>
            }
          />
          <Route
            path="equipment-barcodes"
            element={<Navigate to="/site-photos" replace />}
          />
          <Route
            path="installation-docs"
            element={<Navigate to="/site-photos" replace />}
          />
          <Route
            path="documents/create"
            element={
              <ProtectedRoute requiredPermission="document:upload">
                <CreateDocumentPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="documents"
            element={
              <ProtectedRoute requiredPermission="document:read">
                <DocumentsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="document-vault"
            element={<Navigate to="/documents" replace />}
          />
          <Route path="health" element={<HealthStatusPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </AuthProvider>
  );
};
