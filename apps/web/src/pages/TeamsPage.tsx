import React, { useState, useEffect } from 'react';
import { Users, Plus, AlertCircle, CheckCircle2, Wrench, FolderKanban } from 'lucide-react';
import { apiClient } from '../lib/api.js';
import {
  PageHeader,
  ErpCard,
  KpiStatCard,
  FilterBar,
  ErpModal,
  FormField,
  StatusBadge,
  ERP_INPUT_CLASS,
  ERP_SELECT_CLASS,
  ERP_TEXTAREA_CLASS,
  ERP_BTN_PRIMARY,
  ERP_BTN_SECONDARY
} from '../components/ui/index.js';

interface TeamItem {
  _id: string;
  teamCode: string;
  name: string;
  department: string;
  purpose: string;
  skills: string[];
  eligibility: {
    projectTasks: boolean;
    serviceVisits: boolean;
  };
  isActive: boolean;
  teamLeadId?: {
    _id: string;
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    employeeCode?: string;
  };
  memberUserIds?: Array<{
    _id: string;
    firstName: string;
    lastName: string;
    email: string;
    employeeCode?: string;
  }>;
  activeTasks?: number;
}

export const TeamsPage: React.FC = () => {
  const [teams, setTeams] = useState<TeamItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState('');
  const [selectedDept, setSelectedDept] = useState('');
  const [activeFilter, setActiveFilter] = useState('');

  // Modals
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form State
  const [nameInput, setNameInput] = useState('');
  const [deptInput, setDeptInput] = useState('OPERATIONS');
  const [purposeInput, setPurposeInput] = useState('');
  const [teamLeadIdInput, setTeamLeadIdInput] = useState('');
  const [memberIdsInput, setMemberIdsInput] = useState('');
  const [skillsInput, setSkillsInput] = useState('');
  const [eligProjectTasks, setEligProjectTasks] = useState(true);
  const [eligServiceVisits, setEligServiceVisits] = useState(true);

  const fetchTeams = async () => {
    try {
      setLoading(true);
      setError(null);
      const queryParams = new URLSearchParams();
      if (search.trim()) queryParams.set('search', search.trim());
      if (selectedDept) queryParams.set('department', selectedDept);
      if (activeFilter !== '') queryParams.set('isActive', activeFilter);

      const res = await apiClient<any>(`/teams?${queryParams.toString()}`);
      setTeams(Array.isArray(res) ? res : res?.items || res?.teams || []);
    } catch (err: any) {
      setError(err?.message || 'Failed to load teams.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTeams();
  }, [search, selectedDept, activeFilter]);

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim() || !purposeInput.trim() || !teamLeadIdInput.trim()) {
      setFormError('Team name, purpose, and Team Lead ID are required.');
      return;
    }

    try {
      setIsSubmitting(true);
      setFormError(null);
      const memberUserIds = memberIdsInput
        .split(',')
        .map(s => s.trim())
        .filter(Boolean);
      const skills = skillsInput
        .split(',')
        .map(s => s.trim())
        .filter(Boolean);

      await apiClient('/teams', {
        method: 'POST',
        body: JSON.stringify({
          name: nameInput.trim(),
          department: deptInput,
          purpose: purposeInput.trim(),
          teamLeadId: teamLeadIdInput.trim(),
          memberUserIds,
          skills,
          eligibility: {
            projectTasks: eligProjectTasks,
            serviceVisits: eligServiceVisits
          }
        })
      });

      setCreateModalOpen(false);
      setNameInput('');
      setPurposeInput('');
      setTeamLeadIdInput('');
      setMemberIdsInput('');
      setSkillsInput('');
      fetchTeams();
    } catch (err: any) {
      setFormError(err?.message || 'Failed to create team.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleStatus = async (team: TeamItem) => {
    const nextStatus = !team.isActive;
    const confirmMsg = nextStatus
      ? `Activate team ${team.name}?`
      : `Deactivate team ${team.name}? Members will remain unassigned.`;
    if (!window.confirm(confirmMsg)) return;

    try {
      await apiClient(`/teams/${team._id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({
          isActive: nextStatus,
          reason: nextStatus ? 'Reactivated by manager' : 'Deactivated from UI'
        })
      });
      fetchTeams();
    } catch (err: any) {
      alert(err?.message || 'Failed to update team status.');
    }
  };

  // Stats
  const totalTeams = teams.length;
  const activeCount = teams.filter(t => t.isActive).length;
  const projectEligible = teams.filter(t => t.eligibility?.projectTasks && t.isActive).length;
  const serviceEligible = teams.filter(t => t.eligibility?.serviceVisits && t.isActive).length;

  const resetFilters = () => {
    setSearch('');
    setSelectedDept('');
    setActiveFilter('');
  };
  const hasFilters = Boolean(search.trim() || selectedDept || activeFilter);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Crews & Team Management"
        subtitle="Field installation crews, service technician squads, and departmental squads."
        icon={<Users className="w-6 h-6" />}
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
            <span>Create New Crew/Team</span>
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiStatCard
          label="Total Teams Registered"
          value={totalTeams}
          icon={<Users className="w-4 h-4 text-indigo-500" />}
        />
        <KpiStatCard
          label="Operational Crews"
          value={activeCount}
          valueClassName="text-emerald-600 dark:text-emerald-400"
          icon={<CheckCircle2 className="w-4 h-4 text-emerald-500" />}
        />
        <KpiStatCard
          label="Project Installation Crews"
          value={projectEligible}
          valueClassName="text-solar-600 dark:text-solar-400"
          icon={<FolderKanban className="w-4 h-4 text-solar-500" />}
        />
        <KpiStatCard
          label="Service Squads Eligible"
          value={serviceEligible}
          valueClassName="text-blue-600 dark:text-blue-400"
          icon={<Wrench className="w-4 h-4 text-blue-500" />}
        />
      </div>

      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search team code, crew name, or purpose..."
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
              <option value="OPERATIONS">Operations & Projects</option>
              <option value="SERVICES">Field Service & Maintenance</option>
              <option value="ENGINEERING">Design & Engineering</option>
              <option value="SALES">Sales & BD</option>
            </select>

            <select
              value={activeFilter}
              onChange={e => setActiveFilter(e.target.value)}
              className={ERP_SELECT_CLASS}
            >
              <option value="">All Statuses</option>
              <option value="true">Active Only</option>
              <option value="false">Inactive / Disbanded</option>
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

      {loading ? (
        <div className="p-12 text-center text-muted-foreground">Loading crews & squads...</div>
      ) : teams.length === 0 ? (
        <ErpCard padding="lg" className="text-center text-muted-foreground space-y-1">
          <Users className="w-10 h-10 mx-auto text-muted-foreground/40 mb-2" />
          <p className="font-semibold text-foreground">No teams found matching the filters.</p>
          <p className="text-xs text-muted-foreground">
            Click &apos;Create New Crew/Team&apos; to register one.
          </p>
        </ErpCard>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {teams.map(team => {
            const leadName = team.teamLeadId
              ? `${team.teamLeadId.firstName} ${team.teamLeadId.lastName}`
              : 'Unassigned';
            const memberCount = team.memberUserIds?.length || 0;

            return (
              <ErpCard
                key={team._id}
                padding="md"
                className={`space-y-4 flex flex-col justify-between transition hover:shadow-md ${
                  team.isActive ? '' : 'opacity-75'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded">
                        {team.teamCode}
                      </span>
                      <h3 className="text-base font-bold text-foreground mt-1.5">{team.name}</h3>
                      <span className="text-xs text-muted-foreground">{team.department}</span>
                    </div>
                    <StatusBadge
                      label={team.isActive ? 'Active' : 'Inactive'}
                      tone={team.isActive ? 'success' : 'neutral'}
                    />
                  </div>

                  <p className="text-xs text-muted-foreground line-clamp-2">{team.purpose}</p>

                  <div className="p-3 bg-muted/40 rounded-lg text-xs space-y-1 border border-border/50">
                    <div className="text-muted-foreground font-semibold uppercase text-[10px] tracking-wider">
                      Crew Lead
                    </div>
                    <div className="font-semibold text-foreground">{leadName}</div>
                    {team.teamLeadId?.phone && (
                      <div className="text-muted-foreground text-[11px]">{team.teamLeadId.phone}</div>
                    )}
                  </div>

                  <div className="flex items-center justify-between text-xs pt-1">
                    <span className="text-muted-foreground font-medium">
                      Crew Members: <strong className="text-foreground tabular-nums">{memberCount}</strong>
                    </span>
                    <div className="flex gap-1.5">
                      {team.eligibility?.projectTasks && (
                        <StatusBadge label="Projects" tone="solar" />
                      )}
                      {team.eligibility?.serviceVisits && (
                        <StatusBadge label="Service" tone="info" />
                      )}
                    </div>
                  </div>

                  {team.skills && team.skills.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-1">
                      {team.skills.map((skill, idx) => (
                        <span
                          key={idx}
                          className="text-[10px] px-1.5 py-0.5 bg-muted text-muted-foreground rounded"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-border/70 flex items-center justify-between">
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {team.activeTasks ? `${team.activeTasks} active tasks` : '0 active tasks'}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleToggleStatus(team)}
                    className={`text-xs font-semibold px-2.5 py-1 rounded-lg transition cursor-pointer ${
                      team.isActive
                        ? 'text-rose-600 dark:text-rose-400 hover:bg-rose-500/10'
                        : 'text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10'
                    }`}
                  >
                    {team.isActive ? 'Deactivate' : 'Activate'}
                  </button>
                </div>
              </ErpCard>
            );
          })}
        </div>
      )}

      <ErpModal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        title="Register New Crew / Operational Team"
        subtitle="Crews can be assigned project installation tasks and scheduled service visits."
        icon={<Users className="w-5 h-5 text-indigo-500" />}
        maxWidth="lg"
      >
        {formError && (
          <div className="p-3 bg-destructive/10 text-destructive border border-destructive/20 text-xs rounded-lg flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleCreateTeam} className="space-y-3.5">
          <FormField label="Team Name" required>
            <input
              type="text"
              placeholder="e.g. North Delhi Rooftop Installation Crew A"
              value={nameInput}
              onChange={e => setNameInput(e.target.value)}
              className={ERP_INPUT_CLASS}
              required
            />
          </FormField>

          <FormField label="Department">
            <select
              value={deptInput}
              onChange={e => setDeptInput(e.target.value)}
              className={`w-full ${ERP_SELECT_CLASS}`}
            >
              <option value="OPERATIONS">Operations & Projects</option>
              <option value="SERVICES">Field Service & Maintenance</option>
              <option value="ENGINEERING">Design & Engineering</option>
              <option value="SALES">Sales & BD</option>
            </select>
          </FormField>

          <FormField label="Purpose / Responsibility" required>
            <textarea
              rows={2}
              placeholder="e.g. Turnkey residential solar installations (1-10kW) and mounting structures"
              value={purposeInput}
              onChange={e => setPurposeInput(e.target.value)}
              className={ERP_TEXTAREA_CLASS}
              required
            />
          </FormField>

          <FormField label="Team Lead User ID (Hex Object ID)" required>
            <input
              type="text"
              placeholder="e.g. 64b8f... (Supervisor user ID)"
              value={teamLeadIdInput}
              onChange={e => setTeamLeadIdInput(e.target.value)}
              className={ERP_INPUT_CLASS}
              required
            />
          </FormField>

          <FormField label="Member User IDs (comma-separated Hex IDs)">
            <input
              type="text"
              placeholder="e.g. 64b8f1..., 64b8f2..."
              value={memberIdsInput}
              onChange={e => setMemberIdsInput(e.target.value)}
              className={ERP_INPUT_CLASS}
            />
          </FormField>

          <FormField label="Specialization Skills (comma-separated)">
            <input
              type="text"
              placeholder="e.g. Rooftop-Structure, String-Inverter, Safety-Harness"
              value={skillsInput}
              onChange={e => setSkillsInput(e.target.value)}
              className={ERP_INPUT_CLASS}
            />
          </FormField>

          <div className="pt-1 space-y-2">
            <label className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Assignment Eligibility
            </label>
            <div className="flex flex-wrap gap-4">
              <label className="flex items-center gap-2 text-xs text-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={eligProjectTasks}
                  onChange={e => setEligProjectTasks(e.target.checked)}
                  className="rounded border-input text-solar-600 focus:ring-solar-500"
                />
                <span>Eligible for Project Tasks</span>
              </label>
              <label className="flex items-center gap-2 text-xs text-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={eligServiceVisits}
                  onChange={e => setEligServiceVisits(e.target.checked)}
                  className="rounded border-input text-solar-600 focus:ring-solar-500"
                />
                <span>Eligible for Service Visits</span>
              </label>
            </div>
          </div>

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
              {isSubmitting ? 'Creating Team...' : 'Create Team'}
            </button>
          </div>
        </form>
      </ErpModal>
    </div>
  );
};
