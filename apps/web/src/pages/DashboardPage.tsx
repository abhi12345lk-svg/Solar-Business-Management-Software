/**
 * Rarebox Solar ERP — Unified Role-Based Dashboard Page
 * Automatically detects user role & departmental responsibility:
 * - Admin Panel (SUPERADMIN / ADMIN) -> Central Management Control Room
 * - Sales Panel (SALES_EXECUTIVE / SURVEYOR) -> CRM & Commercial Workspace
 * - Accounts Panel (ACCOUNTS_OFFICER) -> Financial & Billing Treasury Workspace
 * Field installation crew is automatically routed to Site Operations (/site-photos)
 * rather than an executive dashboard.
 */

import React, { useState, useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.js';
import { PanelType, getDefaultPanelForRole, UserRole, Department } from '@ins-solar/shared';
import { AdminDashboard } from '../components/dashboard/AdminDashboard.js';
import { SalesDashboard } from '../components/dashboard/SalesDashboard.js';
import { AccountsDashboard } from '../components/dashboard/AccountsDashboard.js';
import { DateFilterRange } from '../components/dashboard/dashboardUtils.js';

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();

  // Field installation crew does not use an executive analytics dashboard -> route straight to field execution
  if (user?.role === UserRole.INSTALLATION_CREW || user?.role === UserRole.TECHNICIAN) {
    return <Navigate to="/projects" replace />;
  }
  if (user?.department === Department.INVENTORY && user?.role !== UserRole.DEPARTMENT_HEAD) {
    return <Navigate to="/inventory" replace />;
  }

  // Determine initial panel based on authenticated user's role and department
  const resolvedPanel = user?.role
    ? getDefaultPanelForRole(user.role, user.department)
    : PanelType.ADMIN;

  const userDefaultPanel: PanelType =
    resolvedPanel === PanelType.INSTALLER ? PanelType.ADMIN : resolvedPanel;

  // Admins and Superadmins have multi-panel oversight and can toggle between all three panels
  const canSwitchView = !user || user.role === UserRole.SUPERADMIN || user.role === UserRole.ADMIN;

  const [currentView, setCurrentView] = useState<PanelType>(userDefaultPanel);
  const [dateRange] = useState<DateFilterRange>('ALL');

  // Sync currentView if user role loads after initial render
  useEffect(() => {
    if (!canSwitchView) {
      setCurrentView(userDefaultPanel);
    }
  }, [userDefaultPanel, canSwitchView]);

  return (
    <div className="space-y-6 pb-12 max-w-full overflow-x-hidden">
      {/* Distinct Role-Based Dashboard View */}
      {currentView === PanelType.ADMIN && <AdminDashboard dateRange={dateRange} />}

      {currentView === PanelType.SALES && <SalesDashboard dateRange={dateRange} />}

      {currentView === PanelType.ACCOUNTS && <AccountsDashboard dateRange={dateRange} />}
    </div>
  );
};
