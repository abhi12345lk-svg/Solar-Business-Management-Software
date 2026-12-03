import React, { useState, useEffect } from 'react';
import {
  CheckSquare,
  Plus,
  AlertTriangle,
  Clock,
  CheckCircle2,
  AlertCircle,
  ShieldAlert,
  RotateCcw,
  Trash2,
  User,
  Users,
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
  StatusBadge,
  ERP_INPUT_CLASS,
  ERP_SELECT_CLASS,
  ERP_TEXTAREA_CLASS,
  ERP_BTN_PRIMARY,
  ERP_BTN_SECONDARY,
  ERP_BTN_DANGER
} from '../components/ui/index.js';

interface TaskItem {
  _id: string;
  taskNumber?: string;
  taskCode?: string;
  title: string;
  description?: string;
  category: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  status: 'TODO' | 'IN_PROGRESS' | 'BLOCKED' | 'COMPLETED' | 'CANCELLED';
  dueDate?: string;
  isOverdue?: boolean;
  blockerReason?: string;
  completionNotes?: string;
  followUpDate?: string;
  projectId?: {
    _id: string;
    projectNumber?: string;
    projectCode?: string;
    name?: string;
    title?: string;
  };
  customerId?: {
    _id: string;
    customerCode?: string;
    fullName?: string;
    name?: string;
  };
  assignedUserId?: {
    _id: string;
    firstName: string;
    lastName: string;
    email: string;
    employeeCode?: string;
  };
  teamId?: {
    _id: string;
    teamCode: string;
    name: string;
  };
  relatedEntityType?: string;
  relatedEntityId?: string;
}

interface TaskMetadata {
  users: Array<{ _id: string; name: string; email: string; role: string; employeeCode?: string }>;
  teams: Array<{ _id: string; name: string; teamCode: string; purpose?: string }>;
  projects: Array<{ _id: string; projectCode: string; name: string; status: string }>;
  customers: Array<{ _id: string; customerCode: string; name: string; phone?: string }>;
}

const TASK_CATEGORIES: { value: string; label: string }[] = [
  { value: 'PROJECT', label: 'Project Execution (Field/EPC)' },
  { value: 'INSTALLATION_CHECKLIST', label: 'Installation Checklist & Commissioning' },
  { value: 'NET_METERING', label: 'Net Metering & DISCOM Liaison' },
  { value: 'SUBSIDY', label: 'Govt Subsidy (DBT) Documentation' },
  { value: 'DOCUMENT_REVIEW', label: 'Document Review & KYC Verification' },
  { value: 'CUSTOMER_FOLLOWUP', label: 'Customer Milestone & Follow-up' },
  { value: 'SERVICE_COMPLAINT', label: 'Service Complaint & Maintenance' },
  { value: 'GENERAL', label: 'General Operational Task' }
];

export const TasksPage: React.FC = () => {
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Form Metadata
  const [metadata, setMetadata] = useState<TaskMetadata>({
    users: [],
    teams: [],
    projects: [],
    customers: []
  });

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [isOverdueOnly, setIsOverdueOnly] = useState(false);

  // Modals
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [reassignModalOpen, setReassignModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<TaskItem | null>(null);

  // Status Modal Form State
  const [nextStatus, setNextStatus] = useState<
    'TODO' | 'IN_PROGRESS' | 'BLOCKED' | 'COMPLETED' | 'CANCELLED'
  >('IN_PROGRESS');
  const [completionNotes, setCompletionNotes] = useState('');
  const [blockerReason, setBlockerReason] = useState('');
  const [followUpDate, setFollowUpDate] = useState('');

  // Reassign Modal Form State
  const [reassignUserId, setReassignUserId] = useState('');
  const [reassignReason, setReassignReason] = useState('');

  // Create Modal Form State
  const [createTitle, setCreateTitle] = useState('');
  const [createDesc, setCreateDesc] = useState('');
  const [createCategory, setCreateCategory] = useState('PROJECT');
  const [createPriority, setCreatePriority] = useState<'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'>('MEDIUM');
  const [createDueDate, setCreateDueDate] = useState('');
  const [createAssigneeId, setCreateAssigneeId] = useState('');
  const [createTeamId, setCreateTeamId] = useState('');
  const [createProjectId, setCreateProjectId] = useState('');
  const [createCustomerId, setCreateCustomerId] = useState('');

  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Load Metadata
  const fetchMetadata = async () => {
    try {
      const data = await apiClient<TaskMetadata>('/tasks/metadata');
      if (data) {
        setMetadata({
          users: data.users || [],
          teams: data.teams || [],
          projects: data.projects || [],
          customers: data.customers || []
        });
      }
    } catch {
      // Non-blocking fallback
    }
  };

  const fetchTasks = async () => {
    try {
      setLoading(true);
      setError(null);
      const queryParams = new URLSearchParams();
      if (search.trim()) queryParams.set('search', search.trim());
      if (statusFilter) queryParams.set('status', statusFilter);
      if (priorityFilter) queryParams.set('priority', priorityFilter);
      if (categoryFilter) queryParams.set('category', categoryFilter);
      if (isOverdueOnly) queryParams.set('isOverdue', 'true');

      const res = await apiClient<any>(`/tasks?${queryParams.toString()}`);
      setTasks(Array.isArray(res) ? res : res?.items || res?.tasks || []);
    } catch (err: any) {
      setError(err?.message || 'Failed to load unified tasks.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMetadata();
  }, []);

  useEffect(() => {
    fetchTasks();
  }, [search, statusFilter, priorityFilter, categoryFilter, isOverdueOnly]);

  const handleResetFilters = () => {
    setSearch('');
    setStatusFilter('');
    setPriorityFilter('');
    setCategoryFilter('');
    setIsOverdueOnly(false);
  };

  const hasActiveFilters = Boolean(
    search.trim() || statusFilter || priorityFilter || categoryFilter || isOverdueOnly
  );

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createTitle.trim()) {
      setFormError('Task title is required.');
      return;
    }

    try {
      setIsSubmitting(true);
      setFormError(null);
      await apiClient('/tasks', {
        method: 'POST',
        body: JSON.stringify({
          title: createTitle.trim(),
          description: createDesc.trim() || undefined,
          category: createCategory,
          priority: createPriority,
          dueDate: createDueDate ? new Date(createDueDate).toISOString() : undefined,
          assignedUserId: createAssigneeId.trim() || undefined,
          teamId: createTeamId.trim() || undefined,
          projectId: createProjectId.trim() || undefined,
          customerId: createCustomerId.trim() || undefined
        })
      });

      setCreateModalOpen(false);
      setCreateTitle('');
      setCreateDesc('');
      setCreateDueDate('');
      setCreateAssigneeId('');
      setCreateTeamId('');
      setCreateProjectId('');
      setCreateCustomerId('');
      fetchTasks();
    } catch (err: any) {
      setFormError(err?.message || 'Failed to create task.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTask) return;

    if (nextStatus === 'BLOCKED' && !blockerReason.trim()) {
      setFormError('A blocker reason is mandatory when marking a task as BLOCKED.');
      return;
    }

    try {
      setIsSubmitting(true);
      setFormError(null);
      await apiClient(`/tasks/${selectedTask._id}/status`, {
        method: 'POST',
        body: JSON.stringify({
          status: nextStatus,
          completionNotes: nextStatus === 'COMPLETED' ? completionNotes.trim() : undefined,
          blockerReason: nextStatus === 'BLOCKED' ? blockerReason.trim() : undefined,
          followUpDate: followUpDate ? new Date(followUpDate).toISOString() : undefined
        })
      });

      setStatusModalOpen(false);
      setSelectedTask(null);
      setCompletionNotes('');
      setBlockerReason('');
      setFollowUpDate('');
      fetchTasks();
    } catch (err: any) {
      setFormError(err?.message || 'Failed to update task status.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReassign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTask) return;
    if (!reassignUserId.trim()) {
      setFormError('Please select a team member to reassign this task to.');
      return;
    }
    if (!reassignReason.trim()) {
      setFormError('Reassignment reason is required for operational audit trail.');
      return;
    }

    try {
      setIsSubmitting(true);
      setFormError(null);
      await apiClient(`/tasks/${selectedTask._id}/reassign`, {
        method: 'POST',
        body: JSON.stringify({
          assignedUserId: reassignUserId.trim(),
          reason: reassignReason.trim()
        })
      });

      setReassignModalOpen(false);
      setSelectedTask(null);
      setReassignUserId('');
      setReassignReason('');
      fetchTasks();
    } catch (err: any) {
      setFormError(err?.message || 'Failed to reassign task.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteTask = async () => {
    if (!selectedTask) return;
    try {
      setIsSubmitting(true);
      setFormError(null);
      await apiClient(`/tasks/${selectedTask._id}`, {
        method: 'DELETE'
      });
      setDeleteModalOpen(false);
      setSelectedTask(null);
      fetchTasks();
    } catch (err: any) {
      setFormError(err?.message || 'Failed to delete task.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Stats
  const totalCount = tasks.length;
  const inProgressCount = tasks.filter(t => t.status === 'IN_PROGRESS').length;
  const blockedCount = tasks.filter(t => t.status === 'BLOCKED').length;
  const overdueCount = tasks.filter(
    t =>
      t.isOverdue ||
      (t.dueDate &&
        new Date(t.dueDate) < new Date() &&
        t.status !== 'COMPLETED' &&
        t.status !== 'CANCELLED')
  ).length;
  const completedCount = tasks.filter(t => t.status === 'COMPLETED').length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Unified Task Management"
        subtitle="Cross-functional operational tasks across solar EPC projects, field installations, DISCOM net-metering, and subsidy disbursements."
        icon={<CheckSquare className="w-6 h-6" />}
        actions={
          <button
            type="button"
            onClick={() => {
              setFormError(null);
              setCreateModalOpen(true);
            }}
            className={ERP_BTN_PRIMARY}
          >
            <Plus className="w-4 h-4" />
            <span>Create Task</span>
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <KpiStatCard
          label="Total Filtered Tasks"
          value={totalCount}
          icon={<CheckSquare className="w-4 h-4 text-muted-foreground" />}
        />
        <KpiStatCard
          label="In Progress"
          value={inProgressCount}
          valueClassName="text-blue-600 dark:text-blue-400"
          icon={<Clock className="w-4 h-4 text-blue-500" />}
        />
        <KpiStatCard
          label="Blocked Dependencies"
          value={blockedCount}
          valueClassName="text-amber-600 dark:text-amber-400"
          icon={<AlertTriangle className="w-4 h-4 text-amber-500" />}
        />
        <KpiStatCard
          label="Overdue Deadlines"
          value={overdueCount}
          valueClassName="text-rose-600 dark:text-rose-400"
          icon={<ShieldAlert className="w-4 h-4 text-rose-500" />}
        />
        <KpiStatCard
          label="Completed"
          value={completedCount}
          valueClassName="text-emerald-600 dark:text-emerald-400"
          icon={<CheckCircle2 className="w-4 h-4 text-emerald-500" />}
        />
      </div>

      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search task number, title, or details..."
        hasActiveFilters={hasActiveFilters}
        onReset={handleResetFilters}
        filters={
          <>
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              className={ERP_SELECT_CLASS}
            >
              <option value="">All Statuses</option>
              <option value="TODO">To Do</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="BLOCKED">Blocked</option>
              <option value="COMPLETED">Completed</option>
              <option value="CANCELLED">Cancelled</option>
            </select>

            <select
              value={priorityFilter}
              onChange={e => setPriorityFilter(e.target.value)}
              className={ERP_SELECT_CLASS}
            >
              <option value="">All Priorities</option>
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
              <option value="URGENT">Urgent</option>
            </select>

            <select
              value={categoryFilter}
              onChange={e => setCategoryFilter(e.target.value)}
              className={ERP_SELECT_CLASS}
            >
              <option value="">All Categories</option>
              {TASK_CATEGORIES.map(c => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>

            <label className="flex items-center gap-2 text-xs font-semibold text-rose-600 dark:text-rose-400 cursor-pointer px-1 whitespace-nowrap">
              <input
                type="checkbox"
                checked={isOverdueOnly}
                onChange={e => setIsOverdueOnly(e.target.checked)}
                className="rounded border-input text-rose-600 focus:ring-rose-500"
              />
              <span>Show Overdue Only</span>
            </label>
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
        loadingMessage="Loading operational tasks..."
        isEmpty={tasks.length === 0}
        emptyIcon={<CheckSquare className="w-10 h-10" />}
        emptyTitle="No tasks found matching current filters."
        emptyDescription={
          hasActiveFilters
            ? 'Try resetting your filter parameters or search term.'
            : 'Click "Create Task" above to schedule cross-functional work.'
        }
        emptyAction={
          hasActiveFilters ? (
            <button type="button" onClick={handleResetFilters} className={ERP_BTN_SECONDARY}>
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Clear Filters</span>
            </button>
          ) : undefined
        }
      >
        <table className="w-full text-left border-collapse text-sm min-w-[820px]">
          <thead>
            <tr className="bg-muted/40 border-b border-border text-muted-foreground font-semibold text-xs uppercase tracking-wider">
              <th className="py-3 px-4">Task Details</th>
              <th className="py-3 px-4">Category & Scope</th>
              <th className="py-3 px-4">Priority</th>
              <th className="py-3 px-4">Assignee / Team</th>
              <th className="py-3 px-4">Due Date</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {tasks.map(task => {
              const isOverdue =
                task.isOverdue ||
                (task.dueDate &&
                  new Date(task.dueDate) < new Date() &&
                  task.status !== 'COMPLETED' &&
                  task.status !== 'CANCELLED');

              const assigneeName = task.assignedUserId
                ? `${task.assignedUserId.firstName} ${task.assignedUserId.lastName}`.trim()
                : null;

              const categoryLabel =
                TASK_CATEGORIES.find(c => c.value === task.category)?.label ||
                task.category.replace(/_/g, ' ');

              return (
                <tr
                  key={task._id}
                  className={`hover:bg-muted/30 transition ${
                    isOverdue ? 'bg-rose-500/5' : ''
                  }`}
                >
                  <td className="py-3 px-4 max-w-xs">
                    <div className="font-mono text-xs font-bold text-solar-600 dark:text-solar-400">
                      {task.taskCode || task.taskNumber}
                    </div>
                    <div className="font-semibold text-foreground line-clamp-1">{task.title}</div>
                    {task.description && (
                      <div className="text-xs text-muted-foreground line-clamp-1">
                        {task.description}
                      </div>
                    )}
                    {task.blockerReason && (
                      <div className="text-xs text-rose-600 dark:text-rose-400 font-medium mt-0.5 flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        <span>Blocker: {task.blockerReason}</span>
                      </div>
                    )}
                  </td>

                  <td className="py-3 px-4 whitespace-nowrap">
                    <span className="inline-block px-2 py-0.5 rounded text-[11px] font-medium bg-muted text-foreground">
                      {categoryLabel}
                    </span>
                    {task.projectId && (
                      <div className="text-xs text-indigo-600 dark:text-indigo-400 font-mono mt-0.5 flex items-center gap-1">
                        <FolderKanban className="w-3 h-3" />
                        <span>{task.projectId.projectCode || task.projectId.projectNumber || 'Project'}</span>
                      </div>
                    )}
                    {task.customerId && (
                      <div className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
                        <User className="w-3 h-3" />
                        <span className="line-clamp-1">
                          {task.customerId.fullName || task.customerId.name || 'Client'}
                        </span>
                      </div>
                    )}
                  </td>

                  <td className="py-3 px-4 whitespace-nowrap">
                    <StatusBadge
                      label={task.priority}
                      tone={
                        task.priority === 'URGENT'
                          ? 'danger'
                          : task.priority === 'HIGH'
                            ? 'warning'
                            : task.priority === 'MEDIUM'
                              ? 'info'
                              : 'neutral'
                      }
                    />
                  </td>

                  <td className="py-3 px-4 text-xs whitespace-nowrap">
                    {assigneeName ? (
                      <div className="font-medium text-foreground flex items-center gap-1">
                        <User className="w-3.5 h-3.5 text-blue-500" />
                        <span>{assigneeName}</span>
                      </div>
                    ) : task.teamId ? (
                      <div className="font-medium text-indigo-600 dark:text-indigo-400 flex items-center gap-1">
                        <Users className="w-3.5 h-3.5 text-indigo-500" />
                        <span>{task.teamId.name}</span>
                      </div>
                    ) : (
                      <span className="text-muted-foreground italic">Unassigned</span>
                    )}
                  </td>

                  <td className="py-3 px-4 text-xs whitespace-nowrap">
                    {task.dueDate ? (
                      <div
                        className={`font-medium tabular-nums ${
                          isOverdue ? 'text-rose-600 dark:text-rose-400 font-bold' : 'text-foreground'
                        }`}
                      >
                        {new Date(task.dueDate).toLocaleDateString()}
                        {isOverdue && (
                          <span className="block text-[10px] text-rose-500 uppercase tracking-wider font-semibold">
                            Overdue
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className="text-muted-foreground italic">No deadline</span>
                    )}
                  </td>

                  <td className="py-3 px-4 whitespace-nowrap">
                    <StatusBadge
                      label={task.status.replace(/_/g, ' ')}
                      tone={
                        task.status === 'COMPLETED'
                          ? 'success'
                          : task.status === 'IN_PROGRESS'
                            ? 'info'
                            : task.status === 'BLOCKED'
                              ? 'danger'
                              : task.status === 'CANCELLED'
                                ? 'neutral'
                                : 'warning'
                      }
                    />
                  </td>

                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center justify-end gap-1.5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedTask(task);
                          setNextStatus(task.status);
                          setBlockerReason(task.blockerReason || '');
                          setCompletionNotes(task.completionNotes || '');
                          setFollowUpDate(task.followUpDate ? task.followUpDate.slice(0, 10) : '');
                          setFormError(null);
                          setStatusModalOpen(true);
                        }}
                        className="text-xs font-medium text-solar-600 dark:text-solar-400 hover:bg-solar-500/10 px-2 py-1 rounded-lg transition cursor-pointer"
                      >
                        Status
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedTask(task);
                          setReassignUserId(task.assignedUserId?._id || '');
                          setReassignReason('');
                          setFormError(null);
                          setReassignModalOpen(true);
                        }}
                        className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/10 px-2 py-1 rounded-lg transition cursor-pointer"
                      >
                        Reassign
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedTask(task);
                          setFormError(null);
                          setDeleteModalOpen(true);
                        }}
                        className="text-xs font-medium text-rose-500 hover:bg-rose-500/10 p-1.5 rounded-lg transition cursor-pointer"
                        title="Delete Task"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </DataTableContainer>

      <ErpModal
        open={Boolean(statusModalOpen && selectedTask)}
        onClose={() => setStatusModalOpen(false)}
        title={`Update Status: ${selectedTask?.taskCode || selectedTask?.taskNumber || ''}`}
        subtitle={selectedTask?.title}
        maxWidth="md"
      >
        {formError && (
          <div className="p-3 bg-destructive/10 text-destructive border border-destructive/20 text-xs rounded-lg flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleUpdateStatus} className="space-y-3.5">
          <FormField label="Status">
            <select
              value={nextStatus}
              onChange={e => setNextStatus(e.target.value as any)}
              className={`w-full ${ERP_SELECT_CLASS}`}
            >
              <option value="TODO">To Do (Pending)</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="BLOCKED">Blocked (Requires Blocker Reason)</option>
              <option value="COMPLETED">Completed</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </FormField>

          {nextStatus === 'BLOCKED' && (
            <FormField label="Blocker Reason" required>
              <textarea
                rows={2}
                placeholder="e.g. Waiting for DISCOM meter testing inspection approval"
                value={blockerReason}
                onChange={e => setBlockerReason(e.target.value)}
                className={ERP_TEXTAREA_CLASS}
                required
              />
            </FormField>
          )}

          {nextStatus === 'COMPLETED' && (
            <FormField label="Completion Notes">
              <textarea
                rows={2}
                placeholder="e.g. Structure torqued, inverter synched with grid, signed checklist attached."
                value={completionNotes}
                onChange={e => setCompletionNotes(e.target.value)}
                className={ERP_TEXTAREA_CLASS}
              />
            </FormField>
          )}

          <FormField label="Follow-up Date (Optional)">
            <input
              type="date"
              value={followUpDate}
              onChange={e => setFollowUpDate(e.target.value)}
              className={ERP_INPUT_CLASS}
            />
          </FormField>

          <div className="flex justify-end gap-2 pt-3 border-t border-border/70">
            <button
              type="button"
              onClick={() => setStatusModalOpen(false)}
              className={ERP_BTN_SECONDARY}
            >
              Cancel
            </button>
            <button type="submit" disabled={isSubmitting} className={ERP_BTN_PRIMARY}>
              {isSubmitting ? 'Saving...' : 'Update Status'}
            </button>
          </div>
        </form>
      </ErpModal>

      <ErpModal
        open={Boolean(reassignModalOpen && selectedTask)}
        onClose={() => setReassignModalOpen(false)}
        title={`Reassign Task: ${selectedTask?.taskCode || selectedTask?.taskNumber || ''}`}
        subtitle={selectedTask?.title}
        maxWidth="md"
      >
        {formError && (
          <div className="p-3 bg-destructive/10 text-destructive border border-destructive/20 text-xs rounded-lg flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleReassign} className="space-y-3.5">
          <FormField label="Assign To Team Member" required>
            <select
              value={reassignUserId}
              onChange={e => setReassignUserId(e.target.value)}
              className={`w-full ${ERP_SELECT_CLASS}`}
              required
            >
              <option value="">Select Assignee...</option>
              {metadata.users.map(u => (
                <option key={u._id} value={u._id}>
                  {u.name} {u.employeeCode ? `(${u.employeeCode})` : ''} - {u.role}
                </option>
              ))}
            </select>
          </FormField>

          <FormField label="Reason for Reassignment" required>
            <textarea
              rows={2}
              placeholder="e.g. Field engineer on leave, delegated to electrical specialist"
              value={reassignReason}
              onChange={e => setReassignReason(e.target.value)}
              className={ERP_TEXTAREA_CLASS}
              required
            />
          </FormField>

          <div className="flex justify-end gap-2 pt-3 border-t border-border/70">
            <button
              type="button"
              onClick={() => setReassignModalOpen(false)}
              className={ERP_BTN_SECONDARY}
            >
              Cancel
            </button>
            <button type="submit" disabled={isSubmitting} className={ERP_BTN_PRIMARY}>
              {isSubmitting ? 'Reassigning...' : 'Confirm Reassignment'}
            </button>
          </div>
        </form>
      </ErpModal>

      <ErpModal
        open={Boolean(deleteModalOpen && selectedTask)}
        onClose={() => setDeleteModalOpen(false)}
        title="Delete Task"
        icon={<Trash2 className="w-5 h-5 text-rose-500" />}
        maxWidth="sm"
      >
        <p className="text-xs text-muted-foreground">
          Are you sure you want to delete task{' '}
          <strong className="text-foreground font-mono">
            {selectedTask?.taskCode || selectedTask?.taskNumber}
          </strong>
          ? This action will remove the task record and cannot be undone.
        </p>

        {formError && (
          <div className="p-3 bg-destructive/10 text-destructive border border-destructive/20 text-xs rounded-lg flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-3 border-t border-border/70">
          <button
            type="button"
            onClick={() => setDeleteModalOpen(false)}
            className={ERP_BTN_SECONDARY}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDeleteTask}
            disabled={isSubmitting}
            className={ERP_BTN_DANGER}
          >
            {isSubmitting ? 'Deleting...' : 'Delete Task'}
          </button>
        </div>
      </ErpModal>

      <ErpModal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        title="Create Operational Task"
        icon={<CheckSquare className="w-5 h-5 text-solar-500" />}
        maxWidth="lg"
      >
        {formError && (
          <div className="p-3 bg-destructive/10 text-destructive border border-destructive/20 text-xs rounded-lg flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleCreateTask} className="space-y-3.5">
          <FormField label="Task Title" required>
            <input
              type="text"
              placeholder="e.g. Conduct Megger insulation resistance test & inverter sync"
              value={createTitle}
              onChange={e => setCreateTitle(e.target.value)}
              className={ERP_INPUT_CLASS}
              required
            />
          </FormField>

          <FormField label="Description / Operational Instructions">
            <textarea
              rows={2}
              placeholder="Detailed requirements, checklist items or handover notes..."
              value={createDesc}
              onChange={e => setCreateDesc(e.target.value)}
              className={ERP_TEXTAREA_CLASS}
            />
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label="Category">
              <select
                value={createCategory}
                onChange={e => setCreateCategory(e.target.value)}
                className={`w-full ${ERP_SELECT_CLASS}`}
              >
                {TASK_CATEGORIES.map(c => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label="Priority">
              <select
                value={createPriority}
                onChange={e => setCreatePriority(e.target.value as any)}
                className={`w-full ${ERP_SELECT_CLASS}`}
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="URGENT">Urgent (Blocker)</option>
              </select>
            </FormField>
          </div>

          <FormField label="Due Date">
            <input
              type="date"
              value={createDueDate}
              onChange={e => setCreateDueDate(e.target.value)}
              className={ERP_INPUT_CLASS}
            />
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label="Assign To Employee (Optional)">
              <select
                value={createAssigneeId}
                onChange={e => setCreateAssigneeId(e.target.value)}
                className={`w-full ${ERP_SELECT_CLASS}`}
              >
                <option value="">None / Unassigned</option>
                {metadata.users.map(u => (
                  <option key={u._id} value={u._id}>
                    {u.name} {u.employeeCode ? `(${u.employeeCode})` : ''} - {u.role}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label="Assign To Team (Optional)">
              <select
                value={createTeamId}
                onChange={e => setCreateTeamId(e.target.value)}
                className={`w-full ${ERP_SELECT_CLASS}`}
              >
                <option value="">None / Individual Staff</option>
                {metadata.teams.map(t => (
                  <option key={t._id} value={t._id}>
                    {t.name} ({t.teamCode})
                  </option>
                ))}
              </select>
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label="Link Solar Project (Optional)">
              <select
                value={createProjectId}
                onChange={e => setCreateProjectId(e.target.value)}
                className={`w-full ${ERP_SELECT_CLASS}`}
              >
                <option value="">None / General Task</option>
                {metadata.projects.map(p => (
                  <option key={p._id} value={p._id}>
                    {p.projectCode} - {p.name}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label="Customer / Client (Optional)">
              <select
                value={createCustomerId}
                onChange={e => setCreateCustomerId(e.target.value)}
                className={`w-full ${ERP_SELECT_CLASS}`}
              >
                <option value="">None / Internal Task</option>
                {metadata.customers.map(c => (
                  <option key={c._id} value={c._id}>
                    {c.customerCode} - {c.name} {c.phone ? `(${c.phone})` : ''}
                  </option>
                ))}
              </select>
            </FormField>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-border/70">
            <button
              type="button"
              onClick={() => setCreateModalOpen(false)}
              className={ERP_BTN_SECONDARY}
            >
              Cancel
            </button>
            <button type="submit" disabled={isSubmitting} className={ERP_BTN_PRIMARY}>
              {isSubmitting ? 'Creating...' : 'Create Task'}
            </button>
          </div>
        </form>
      </ErpModal>
    </div>
  );
};
