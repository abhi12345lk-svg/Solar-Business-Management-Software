import React, { useState, useEffect } from 'react';
import {
  Users,
  Plus,
  UserCheck,
  UserX,
  AlertCircle,
  Clock,
  FolderKanban
} from 'lucide-react';
import { apiClient } from '../lib/api.js';
import {
  PageHeader,
  KpiStatCard,
  FilterBar,
  DataTableContainer,
  ErpModal,
  FormField,
  ERP_INPUT_CLASS,
  ERP_SELECT_CLASS,
  ERP_TEXTAREA_CLASS,
  ERP_BTN_PRIMARY,
  ERP_BTN_SECONDARY,
  ERP_BTN_DANGER
} from '../components/ui/index.js';

interface EmployeeItem {
  _id: string;
  employeeCode: string;
  designation: string;
  department: string;
  isTeamLead: boolean;
  employmentStatus: string;
  availability: string;
  joiningDate: string;
  skills: string[];
  isActive: boolean;
  notes?: string;
  userId?: {
    _id: string;
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    role: string;
    department: string;
    isActive: boolean;
  };
  teamId?: {
    _id: string;
    teamCode: string;
    name: string;
    purpose: string;
  };
  workload?: {
    activeTasks: number;
    activeVisits: number;
    activeProjects: number;
  };
}

export const EmployeesPage: React.FC = () => {
  const [employees, setEmployees] = useState<EmployeeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState('');
  const [selectedDept, setSelectedDept] = useState('');
  const [selectedAvailability, setSelectedAvailability] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');

  // Modals
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [deactivateModalOpen, setDeactivateModalOpen] = useState(false);
  const [targetEmployee, setTargetEmployee] = useState<EmployeeItem | null>(null);
  const [availableUsers, setAvailableUsers] = useState<
    Array<{
      _id: string;
      firstName: string;
      lastName: string;
      email: string;
      phone?: string;
      role: string;
      department?: string;
      isActive?: boolean;
    }>
  >([]);
  const [loadingAvailableUsers, setLoadingAvailableUsers] = useState(false);

  // Form State for Profile Creation
  const [userIdInput, setUserIdInput] = useState('');
  const [designationInput, setDesignationInput] = useState('');
  const [departmentInput, setDepartmentInput] = useState('OPERATIONS');
  const [skillsInput, setSkillsInput] = useState('');
  const [notesInput, setNotesInput] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Create Login User Modal
  const [createUserModalOpen, setCreateUserModalOpen] = useState(false);
  const [newUserForm, setNewUserForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
    role: 'SALES_EXECUTIVE',
    department: 'OPERATIONS'
  });
  const [creatingUser, setCreatingUser] = useState(false);
  const [userFormError, setUserFormError] = useState<string | null>(null);

  // Deactivation Form
  const [reassignUserId, setReassignUserId] = useState('');
  const [deactivationReason, setDeactivationReason] = useState('');

  const fetchEmployees = async () => {
    try {
      setLoading(true);
      setError(null);
      const queryParams = new URLSearchParams();
      if (search.trim()) queryParams.set('search', search.trim());
      if (selectedDept) queryParams.set('department', selectedDept);
      if (selectedAvailability) queryParams.set('availability', selectedAvailability);
      if (selectedStatus) queryParams.set('employmentStatus', selectedStatus);

      const res = await apiClient<any>(`/employees?${queryParams.toString()}`);
      setEmployees(Array.isArray(res) ? res : res?.items || res?.employees || []);
    } catch (err: any) {
      setError(err?.message || 'Failed to load employees.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, [search, selectedDept, selectedAvailability, selectedStatus]);

  const fetchAvailableUsers = async () => {
    try {
      setLoadingAvailableUsers(true);
      const res = await apiClient<any>('/employees/available-users');
      setAvailableUsers(Array.isArray(res) ? res : res?.items || []);
    } catch {
      setAvailableUsers([]);
    } finally {
      setLoadingAvailableUsers(false);
    }
  };

  useEffect(() => {
    if (createModalOpen) {
      fetchAvailableUsers();
    }
  }, [createModalOpen]);

  const handleCreateLoginUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserForm.firstName.trim() || !newUserForm.email.trim() || newUserForm.password.length < 6) {
      setUserFormError('First name, valid email, and password (min 6 chars) are required.');
      return;
    }
    try {
      setCreatingUser(true);
      setUserFormError(null);
      const created = await apiClient<any>('/employees/create-user', {
        method: 'POST',
        body: JSON.stringify(newUserForm)
      });
      setCreateUserModalOpen(false);
      setNewUserForm({
        firstName: '',
        lastName: '',
        email: '',
        phone: '',
        password: '',
        role: 'SALES_EXECUTIVE',
        department: 'OPERATIONS'
      });
      await fetchAvailableUsers();
      if (created?._id) {
        setUserIdInput(created._id);
        setCreateModalOpen(true);
      }
    } catch (err: any) {
      setUserFormError(err?.message || 'Failed to create login user.');
    } finally {
      setCreatingUser(false);
    }
  };

  const handleCreateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userIdInput.trim() || !designationInput.trim()) {
      setFormError('User ID and Designation are required.');
      return;
    }

    try {
      setIsSubmitting(true);
      setFormError(null);
      const skills = skillsInput
        .split(',')
        .map(s => s.trim())
        .filter(Boolean);

      await apiClient('/employees', {
        method: 'POST',
        body: JSON.stringify({
          userId: userIdInput.trim(),
          designation: designationInput.trim(),
          department: departmentInput,
          skills,
          notes: notesInput.trim() || undefined
        })
      });

      setCreateModalOpen(false);
      setUserIdInput('');
      setDesignationInput('');
      setSkillsInput('');
      setNotesInput('');
      fetchEmployees();
    } catch (err: any) {
      setFormError(err?.message || 'Failed to create employee profile.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeactivate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetEmployee) return;

    try {
      setIsSubmitting(true);
      setFormError(null);
      await apiClient(`/employees/${targetEmployee._id}/deactivate`, {
        method: 'PATCH',
        body: JSON.stringify({
          reassignToUserId: reassignUserId.trim() || undefined,
          deactivationReason: deactivationReason.trim() || 'Voluntary exit'
        })
      });

      setDeactivateModalOpen(false);
      setTargetEmployee(null);
      setReassignUserId('');
      setDeactivationReason('');
      fetchEmployees();
    } catch (err: any) {
      setFormError(err?.message || 'Failed to deactivate employee.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Stats calculation
  const totalEmployees = employees.length;
  const activeCount = employees.filter(e => e.isActive).length;
  const availableCount = employees.filter(e => e.availability === 'AVAILABLE' && e.isActive).length;
  const totalWorkload = employees.reduce(
    (sum, e) => sum + (e.workload?.activeTasks || 0) + (e.workload?.activeVisits || 0),
    0
  );

  const resetFilters = () => {
    setSearch('');
    setSelectedDept('');
    setSelectedAvailability('');
    setSelectedStatus('');
  };
  const hasFilters = Boolean(search.trim() || selectedDept || selectedAvailability || selectedStatus);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Employee Directory & Workload"
        subtitle="Internal operations staff, crew assignments, real-time workload, and skills inventory."
        icon={<Users className="w-6 h-6" />}
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setUserFormError(null);
                setCreateUserModalOpen(true);
              }}
              className={ERP_BTN_SECONDARY}
            >
              <Plus className="w-4 h-4" />
              <span>Create Login User</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setFormError(null);
                setCreateModalOpen(true);
              }}
              className={ERP_BTN_PRIMARY}
            >
              <Plus className="w-4 h-4" />
              <span>Link New Employee</span>
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiStatCard
          label="Total Personnel"
          value={totalEmployees}
          icon={<Users className="w-4 h-4 text-solar-500" />}
        />
        <KpiStatCard
          label="Active Employment"
          value={activeCount}
          valueClassName="text-emerald-600 dark:text-emerald-400"
          icon={<UserCheck className="w-4 h-4 text-emerald-500" />}
        />
        <KpiStatCard
          label="Available For Dispatch"
          value={availableCount}
          valueClassName="text-blue-600 dark:text-blue-400"
          icon={<Clock className="w-4 h-4 text-blue-500" />}
        />
        <KpiStatCard
          label="Assigned Tasks & Visits"
          value={totalWorkload}
          valueClassName="text-indigo-600 dark:text-indigo-400"
          icon={<FolderKanban className="w-4 h-4 text-indigo-500" />}
        />
      </div>

      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search code, designation, or keywords..."
        hasActiveFilters={hasFilters}
        onReset={resetFilters}
        filters={
          <>
            <select
              value={selectedDept}
              onChange={e => setSelectedDept(e.target.value)}
              className={ERP_SELECT_CLASS}
            >
              <option value="">All Departments</option>
              <option value="ADMIN">Management (Admin)</option>
              <option value="SALES">Sales &amp; Marketing</option>
              <option value="ACCOUNTS">Finance &amp; Accounts</option>
              <option value="OPERATIONS">Field Operations &amp; Installation</option>
            </select>

            <select
              value={selectedAvailability}
              onChange={e => setSelectedAvailability(e.target.value)}
              className={ERP_SELECT_CLASS}
            >
              <option value="">All Availability</option>
              <option value="AVAILABLE">Available</option>
              <option value="BUSY">Busy</option>
              <option value="ON_LEAVE">On Leave</option>
            </select>

            <select
              value={selectedStatus}
              onChange={e => setSelectedStatus(e.target.value)}
              className={ERP_SELECT_CLASS}
            >
              <option value="">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="PROBATION">Probation</option>
              <option value="NOTICE_PERIOD">Notice Period</option>
              <option value="TERMINATED">Terminated</option>
            </select>
          </>
        }
      />

      {error && (
        <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-xl text-destructive text-sm flex items-center gap-2">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <DataTableContainer
        loading={loading}
        loadingMessage="Loading employee directory..."
        isEmpty={employees.length === 0}
        emptyIcon={<Users className="w-10 h-10" />}
        emptyTitle="No employee profiles found."
        emptyDescription="Try adjusting search filters or link a user account."
      >
        <table className="w-full text-left border-collapse text-sm min-w-[780px]">
          <thead>
            <tr className="bg-muted/40 border-b border-border text-muted-foreground font-semibold text-xs uppercase tracking-wider">
              <th className="py-3 px-4">Employee</th>
              <th className="py-3 px-4">Designation & Dept</th>
              <th className="py-3 px-4">Team</th>
              <th className="py-3 px-4">Availability</th>
              <th className="py-3 px-4">Workload</th>
              <th className="py-3 px-4">Skills</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {employees.map(emp => {
              const fullName = emp.userId
                ? `${emp.userId.firstName} ${emp.userId.lastName}`
                : 'Unlinked Staff';
              const email = emp.userId?.email || 'No email';
              const phone = emp.userId?.phone;

              return (
                <tr key={emp._id} className="hover:bg-muted/30 transition">
                  <td className="py-3 px-4">
                    <div className="font-medium text-foreground">{fullName}</div>
                    <div className="text-xs text-solar-600 dark:text-solar-400 font-mono font-semibold">
                      {emp.employeeCode}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {email} {phone ? `• ${phone}` : ''}
                    </div>
                  </td>

                  <td className="py-3 px-4">
                    <div className="font-medium text-foreground">{emp.designation}</div>
                    <span className="inline-block mt-0.5 text-xs px-2 py-0.5 bg-muted text-muted-foreground rounded">
                      {emp.department}
                    </span>
                  </td>

                  <td className="py-3 px-4 whitespace-nowrap">
                    {emp.teamId ? (
                      <div className="flex flex-col">
                        <span className="font-medium text-foreground">{emp.teamId.name}</span>
                        <span className="text-xs text-muted-foreground font-mono">
                          {emp.teamId.teamCode}
                        </span>
                        {emp.isTeamLead && (
                          <span className="text-[10px] uppercase font-bold text-solar-600 dark:text-solar-400">
                            Team Lead
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className="text-muted-foreground text-xs italic">Unassigned</span>
                    )}
                  </td>

                  <td className="py-3 px-4 whitespace-nowrap">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`w-2 h-2 rounded-full ${
                          emp.availability === 'AVAILABLE'
                            ? 'bg-emerald-500'
                            : emp.availability === 'BUSY'
                              ? 'bg-amber-500'
                              : 'bg-rose-400'
                        }`}
                      />
                      <span className="text-xs font-medium text-foreground capitalize">
                        {(emp.availability || 'unknown').toLowerCase().replace(/_/g, ' ')}
                      </span>
                    </div>
                    {!emp.isActive && (
                      <span className="inline-block mt-1 text-[10px] px-1.5 py-0.5 bg-rose-500/10 text-rose-600 dark:text-rose-400 rounded font-bold uppercase">
                        Deactivated
                      </span>
                    )}
                  </td>

                  <td className="py-3 px-4 whitespace-nowrap">
                    <div className="flex items-center gap-2 text-xs">
                      <span
                        className={`px-2 py-0.5 rounded font-mono font-medium ${
                          (emp.workload?.activeTasks || 0) > 0
                            ? 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-500/20'
                            : 'bg-muted text-muted-foreground'
                        }`}
                        title="Active Project Tasks"
                      >
                        {emp.workload?.activeTasks || 0} tasks
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded font-mono font-medium ${
                          (emp.workload?.activeVisits || 0) > 0
                            ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20'
                            : 'bg-muted text-muted-foreground'
                        }`}
                        title="Active Service Visits"
                      >
                        {emp.workload?.activeVisits || 0} visits
                      </span>
                    </div>
                  </td>

                  <td className="py-3 px-4">
                    <div className="flex flex-wrap gap-1 max-w-[200px]">
                      {emp.skills && emp.skills.length > 0 ? (
                        emp.skills.slice(0, 3).map((skill, idx) => (
                          <span
                            key={idx}
                            className="text-[11px] px-1.5 py-0.5 bg-muted text-muted-foreground rounded"
                          >
                            {skill}
                          </span>
                        ))
                      ) : (
                        <span className="text-muted-foreground text-xs italic">None</span>
                      )}
                      {emp.skills && emp.skills.length > 3 && (
                        <span className="text-[10px] text-muted-foreground">
                          +{emp.skills.length - 3}
                        </span>
                      )}
                    </div>
                  </td>

                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    {emp.isActive ? (
                      <button
                        type="button"
                        onClick={() => {
                          setTargetEmployee(emp);
                          setFormError(null);
                          setDeactivateModalOpen(true);
                        }}
                        className="text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 font-medium px-2.5 py-1 rounded-lg transition cursor-pointer"
                      >
                        Deactivate
                      </button>
                    ) : (
                      <span className="text-xs text-muted-foreground italic">Archived</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </DataTableContainer>

      <ErpModal
        open={createUserModalOpen}
        onClose={() => setCreateUserModalOpen(false)}
        title="Create Staff Login User"
        subtitle="Create a new login account (email & password) for staff, then link their employee profile."
        icon={<Users className="w-5 h-5 text-solar-500" />}
        maxWidth="md"
      >
        {userFormError && (
          <div className="p-3 bg-destructive/10 text-destructive border border-destructive/20 text-xs rounded-lg flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{userFormError}</span>
          </div>
        )}

        <form onSubmit={handleCreateLoginUser} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <FormField label="First Name" required>
              <input
                type="text"
                required
                placeholder="e.g. Rahul"
                value={newUserForm.firstName}
                onChange={e => setNewUserForm(prev => ({ ...prev, firstName: e.target.value }))}
                className={ERP_INPUT_CLASS}
              />
            </FormField>
            <FormField label="Last Name">
              <input
                type="text"
                placeholder="e.g. Sharma"
                value={newUserForm.lastName}
                onChange={e => setNewUserForm(prev => ({ ...prev, lastName: e.target.value }))}
                className={ERP_INPUT_CLASS}
              />
            </FormField>
          </div>

          <FormField label="Email" required>
            <input
              type="email"
              required
              placeholder="e.g. rahul@inssolar.com"
              value={newUserForm.email}
              onChange={e => setNewUserForm(prev => ({ ...prev, email: e.target.value }))}
              className={ERP_INPUT_CLASS}
            />
          </FormField>

          <div className="grid grid-cols-2 gap-3">
            <FormField label="Phone">
              <input
                type="text"
                placeholder="e.g. 9876543210"
                value={newUserForm.phone}
                onChange={e => setNewUserForm(prev => ({ ...prev, phone: e.target.value }))}
                className={ERP_INPUT_CLASS}
              />
            </FormField>
            <FormField label="Password (min 6 chars)" required>
              <input
                type="password"
                required
                minLength={6}
                placeholder="••••••••"
                value={newUserForm.password}
                onChange={e => setNewUserForm(prev => ({ ...prev, password: e.target.value }))}
                className={ERP_INPUT_CLASS}
              />
            </FormField>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <FormField label="Role">
              <select
                value={newUserForm.role}
                onChange={e => setNewUserForm(prev => ({ ...prev, role: e.target.value }))}
                className={`w-full ${ERP_SELECT_CLASS}`}
              >
                <option value="SALES_EXECUTIVE">Sales Executive</option>
                <option value="ACCOUNTS_OFFICER">Accounts Officer</option>
                <option value="INSTALLATION_CREW">Installation Crew</option>
                <option value="SURVEYOR">Surveyor</option>
                <option value="ADMIN">Admin</option>
              </select>
            </FormField>
            <FormField label="Department">
              <select
                value={newUserForm.department}
                onChange={e => setNewUserForm(prev => ({ ...prev, department: e.target.value }))}
                className={`w-full ${ERP_SELECT_CLASS}`}
              >
                <option value="OPERATIONS">Operations</option>
                <option value="SALES">Sales</option>
                <option value="ACCOUNTS">Accounts</option>
                <option value="ADMIN">Admin</option>
              </select>
            </FormField>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-border/70">
            <button
              type="button"
              onClick={() => setCreateUserModalOpen(false)}
              className={ERP_BTN_SECONDARY}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creatingUser}
              className={ERP_BTN_PRIMARY}
            >
              {creatingUser ? 'Creating...' : 'Create User'}
            </button>
          </div>
        </form>
      </ErpModal>

      <ErpModal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        title="Link Employee Profile"
        subtitle="Attach operational HR metadata to an existing user without duplicating authentication credentials."
        icon={<UserCheck className="w-5 h-5 text-solar-500" />}
        maxWidth="md"
      >
        {formError && (
          <div className="p-3 bg-destructive/10 text-destructive border border-destructive/20 text-xs rounded-lg flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleCreateProfile} className="space-y-3.5">
          <FormField label="Select User" required>
            <select
              value={userIdInput}
              onChange={e => setUserIdInput(e.target.value)}
              className={`w-full ${ERP_SELECT_CLASS}`}
              required
              disabled={loadingAvailableUsers}
            >
              <option value="">
                {loadingAvailableUsers
                  ? 'Loading available users...'
                  : availableUsers.length === 0
                    ? 'No unlinked users available'
                    : '-- Select an existing user --'}
              </option>
              {availableUsers.map(u => (
                <option key={u._id} value={u._id}>
                  {`${u.firstName || ''} ${u.lastName || ''}`.trim() || u.email} — {u.email} ({u.role})
                </option>
              ))}
            </select>
            {!loadingAvailableUsers && availableUsers.length === 0 && (
              <p className="text-[11px] text-amber-600 mt-1">
                All existing user accounts are already linked to employee profiles.
              </p>
            )}
          </FormField>

          <FormField label="Designation / Role" required>
            <input
              type="text"
              placeholder="e.g. Solar Installer, Sales Executive"
              value={designationInput}
              onChange={e => setDesignationInput(e.target.value)}
              className={ERP_INPUT_CLASS}
              required
            />
          </FormField>

          <FormField label="Department / Panel">
            <select
              value={departmentInput}
              onChange={e => setDepartmentInput(e.target.value)}
              className={`w-full ${ERP_SELECT_CLASS}`}
            >
              <option value="ADMIN">Management (Admin)</option>
              <option value="SALES">Sales &amp; Marketing</option>
              <option value="ACCOUNTS">Finance &amp; Accounts</option>
              <option value="OPERATIONS">Field Operations &amp; Installation</option>
            </select>
          </FormField>

          <FormField label="Skills (Optional)">
            <input
              type="text"
              placeholder="e.g. Panel Fitting, Wiring, Inverter Setup"
              value={skillsInput}
              onChange={e => setSkillsInput(e.target.value)}
              className={ERP_INPUT_CLASS}
            />
          </FormField>

          <FormField label="Notes (Optional)">
            <textarea
              rows={2}
              placeholder="Any additional notes..."
              value={notesInput}
              onChange={e => setNotesInput(e.target.value)}
              className={ERP_TEXTAREA_CLASS}
            />
          </FormField>

          <div className="flex justify-end gap-2 pt-3 border-t border-border/70">
            <button
              type="button"
              onClick={() => setCreateModalOpen(false)}
              className={ERP_BTN_SECONDARY}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className={ERP_BTN_PRIMARY}
            >
              {isSubmitting ? 'Linking...' : 'Save Profile'}
            </button>
          </div>
        </form>
      </ErpModal>

      <ErpModal
        open={Boolean(deactivateModalOpen && targetEmployee)}
        onClose={() => {
          setDeactivateModalOpen(false);
          setTargetEmployee(null);
        }}
        title={`Deactivate Employee: ${targetEmployee?.employeeCode || ''}`}
        subtitle="This action terminates active employment status and revokes system access. Historical logs are permanently preserved."
        icon={<UserX className="w-5 h-5 text-rose-500" />}
        maxWidth="md"
      >
        {formError && (
          <div className="p-3 bg-destructive/10 text-destructive border border-destructive/20 text-xs rounded-lg flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleDeactivate} className="space-y-3.5">
          <FormField label="Reassign Active Tasks/Visits To (Optional)">
            <select
              value={reassignUserId}
              onChange={e => setReassignUserId(e.target.value)}
              className={`w-full ${ERP_SELECT_CLASS}`}
            >
              <option value="">-- Leave unassigned / Do not reassign --</option>
              {employees
                .filter(emp => emp.isActive && emp._id !== targetEmployee?._id && emp.userId?._id)
                .map(emp => (
                  <option key={emp._id} value={emp.userId!._id}>
                    {`${emp.userId!.firstName || ''} ${emp.userId!.lastName || ''}`.trim() || emp.userId!.email} — {emp.designation} ({emp.department})
                  </option>
                ))}
            </select>
          </FormField>

          <FormField label="Reason for Deactivation" required>
            <textarea
              rows={3}
              placeholder="e.g. Resignation, Role Relocation, Contract Completion..."
              value={deactivationReason}
              onChange={e => setDeactivationReason(e.target.value)}
              className={ERP_TEXTAREA_CLASS}
              required
            />
          </FormField>

          <div className="flex justify-end gap-2 pt-3 border-t border-border/70">
            <button
              type="button"
              onClick={() => {
                setDeactivateModalOpen(false);
                setTargetEmployee(null);
              }}
              className={ERP_BTN_SECONDARY}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className={ERP_BTN_DANGER}
            >
              {isSubmitting ? 'Deactivating...' : 'Confirm Deactivation'}
            </button>
          </div>
        </form>
      </ErpModal>
    </div>
  );
};
