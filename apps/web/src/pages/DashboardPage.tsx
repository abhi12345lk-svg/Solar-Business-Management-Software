/**
 * Rarebox Solar ERP — Unified Role-Based Dashboard Page
 * Same clean sky-blue flow layout across every panel, with modules tailored per role:
 * - Admin Panel -> Full Executive Overview (5 sections)
 * - Sales Panel -> Sales Pipeline + Projects & Liaison + Collections & Team
 * - Accounts Panel -> Billing & Inflow + Payables & Expenses
 * - Field Crew -> Routed directly to /projects
 */

import React, { useState, useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.js';
import { PanelType, getDefaultPanelForRole, UserRole, Department } from '@ins-solar/shared';
import { AdminDashboard } from '../components/dashboard/AdminDashboard.js';
import { AccountsDashboard } from '../components/dashboard/AccountsDashboard.js';
import { DateFilterRange } from '../components/dashboard/dashboardUtils.js';

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();

  if (user?.role === UserRole.INSTALLATION_CREW || user?.role === UserRole.TECHNICIAN) {
    return <Navigate to="/projects" replace />;
  }
  if (user?.department === Department.INVENTORY && user?.role !== UserRole.DEPARTMENT_HEAD) {
    return <Navigate to="/inventory" replace />;
  }

  const resolvedPanel = user?.role
    ? getDefaultPanelForRole(user.role, user.department)
    : PanelType.ADMIN;

  const userDefaultPanel: PanelType =
    resolvedPanel === PanelType.INSTALLER ? PanelType.ADMIN : resolvedPanel;

  const canSwitchView = !user || user.role === UserRole.SUPERADMIN || user.role === UserRole.ADMIN;

  const [currentView, setCurrentView] = useState<PanelType>(userDefaultPanel);
  const [dateRange] = useState<DateFilterRange>('ALL');

  useEffect(() => {
    if (!canSwitchView) {
      setCurrentView(userDefaultPanel);
    }
  }, [userDefaultPanel, canSwitchView]);

  return (
    <div className="space-y-6 pb-12 max-w-full overflow-x-hidden">
      {currentView === PanelType.ADMIN && <AdminDashboard dateRange={dateRange} />}
      {currentView === PanelType.SALES && <AdminDashboard dateRange={dateRange} />}
      {currentView === PanelType.ACCOUNTS && <AccountsDashboard dateRange={dateRange} />}
    </div>
  );
};
