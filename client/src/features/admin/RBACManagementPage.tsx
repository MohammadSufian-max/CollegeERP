import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft, ShieldCheck, KeyRound, Users, Plus, RefreshCw, Search,
  Trash2, AlertCircle, GraduationCap, LayoutDashboard,
  UserRound, Building2, BookOpen, CalendarDays, ClipboardCheck, FileText,
  LogOut,
} from "lucide-react";
import { useAuthStore } from "@/stores/authStore";

import { rbacApi } from "./rbacApi";

type Tab = "roles" | "permissions" | "assignments";

type Permission = {
  id: number;
  name: string;
  description?: string | null;
  module: string;
  action: string;
};

type Role = {
  id: number;
  name: string;
  description?: string | null;
  isActive: boolean;
  isSystem: boolean;
  rolePermissions?: {
    permission: Permission;
  }[];
};

type RBACUser = {
  id: number;
  fullName: string;
  email: string;
  role: string;
  roleAssignments?: {
    role: {
      id: number;
    };
  }[];
};

const navItems = [
  { label: "Overview", icon: LayoutDashboard, path: "/admin" },
  { label: "Students", icon: GraduationCap, path: "/admin/students" },
  { label: "Faculty", icon: UserRound, path: "/admin/faculty" },
  { label: "Departments", icon: Building2, path: "/admin/departments" },
  { label: "Subjects", icon: BookOpen, path: "/admin/subjects" },
  { label: "Timetable", icon: CalendarDays, path: "/admin/timetable" },
  { label: "Attendance", icon: ClipboardCheck, path: "/admin/attendance" },
  { label: "Marks & Results", icon: FileText, path: "/admin/marks" },
  { label: "Access Control", path: "/admin/access-control", icon: ShieldCheck },
];

const panel = "rounded-2xl border border-slate-800 bg-[#101A2B]";
const field = "w-full rounded-xl border border-slate-700 bg-[#0B1423] px-3 py-2.5 text-sm text-white outline-none placeholder:text-slate-500 focus:border-cyan-400";
const primary = "inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50";
const secondary = "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 px-3 py-2 text-sm text-slate-300 transition hover:border-cyan-400/40 hover:text-cyan-300 disabled:opacity-50";

export default function RBACManagementPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const [tab, setTab] = useState<Tab>("roles");
  const [selectedRoleId, setSelectedRoleId] = useState<number | null>(null);
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [roleName, setRoleName] = useState("");
  const [roleDescription, setRoleDescription] = useState("");
  const [permissionModule, setPermissionModule] = useState("");
  const [permissionAction, setPermissionAction] = useState("");
  const [permissionDescription, setPermissionDescription] = useState("");
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");

const rolesQuery = useQuery<Role[]>({
  queryKey: ["rbac-roles"],
  queryFn: async () => (await rbacApi.getRoles()) as Role[],
});

const permissionsQuery = useQuery<Permission[]>({
  queryKey: ["rbac-permissions"],
  queryFn: async () => (await rbacApi.getPermissions()) as Permission[],
});

const usersQuery = useQuery<RBACUser[]>({
  queryKey: ["rbac-users"],
  queryFn: async () => (await rbacApi.getUsers()) as RBACUser[],
});

  const roles = rolesQuery.data ?? [];
  const permissions = permissionsQuery.data ?? [];
  const users = (usersQuery.data ?? []).filter((u) => u.role !== "ADMIN");
  const selectedRole = roles.find((r) => r.id === selectedRoleId) ?? roles[0] ?? null;
  const selectedUser = users.find((u) => u.id === selectedUserId) ?? users[0] ?? null;

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["rbac-roles"] });
    queryClient.invalidateQueries({ queryKey: ["rbac-permissions"] });
    queryClient.invalidateQueries({ queryKey: ["rbac-users"] });
  };

  const createRoleMutation = useMutation({
    mutationFn: rbacApi.createRole,
    onSuccess: () => { setRoleName(""); setRoleDescription(""); setNotice("Role created successfully."); invalidate(); },
    onError: () => setNotice("Unable to create role. Check the API response and try again."),
  });
  const deleteRoleMutation = useMutation({
    mutationFn: rbacApi.deleteRole,
    onSuccess: () => { setSelectedRoleId(null); setNotice("Role deleted."); invalidate(); },
    onError: () => setNotice("Unable to delete this role. It may be a system role or currently assigned."),
  });
  const savePermissionsMutation = useMutation({
    mutationFn: ({ roleId, ids }: { roleId: number; ids: number[] }) => rbacApi.updateRolePermissions(roleId, ids),
    onSuccess: () => { setNotice("Role permissions updated."); invalidate(); },
    onError: () => setNotice("Unable to update role permissions."),
  });
  const createPermissionMutation = useMutation({
    mutationFn: rbacApi.createPermission,
    onSuccess: () => { setPermissionModule(""); setPermissionAction(""); setPermissionDescription(""); setNotice("Permission created."); invalidate(); },
    onError: () => setNotice("Unable to create permission. This module/action may already exist."),
  });
  const saveUserRolesMutation = useMutation({
    mutationFn: ({ userId, ids }: { userId: number; ids: number[] }) => rbacApi.updateUserRoles(userId, ids),
    onSuccess: () => { setNotice("User roles updated."); invalidate(); },
    onError: () => setNotice("Unable to update user roles."),
  });

  const rolePermissionIds = useMemo(
    () => new Set((selectedRole?.rolePermissions ?? []).map((rp) => rp.permission.id)),
    [selectedRole]
  );
  const userRoleIds = useMemo(
    () => new Set((selectedUser?.roleAssignments ?? []).map((a) => a.role.id)),
    [selectedUser]
  );
  const filteredPermissions = permissions.filter((p) =>
    `${p.name} ${p.description ?? ""}`.toLowerCase().includes(search.toLowerCase())
  );

  const refresh = () => { rolesQuery.refetch(); permissionsQuery.refetch(); usersQuery.refetch(); };
  const loading = rolesQuery.isLoading || permissionsQuery.isLoading || usersQuery.isLoading;
  const error = rolesQuery.isError || permissionsQuery.isError || usersQuery.isError;

  return (
    <div className="min-h-screen bg-[#080E1B] text-slate-100">
      <div className="flex min-h-screen">
        <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-800 bg-[#0D1626] lg:flex">
          <div className="flex h-20 items-center gap-3 border-b border-slate-800 px-6">
            <div className="rounded-xl bg-cyan-400/10 p-2.5 text-cyan-300"><GraduationCap size={25} /></div>
            <div><h1 className="font-bold tracking-wide">College ERP</h1><p className="text-xs text-slate-500">Administration</p></div>
          </div>
          <div className="px-4 pt-7">
            <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">Main Menu</p>
            <nav className="space-y-1">
              {navItems.map(({ label, icon: Icon, path }) => (
                <button key={label} onClick={() => navigate(path)} className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm text-slate-400 transition hover:bg-white/5 hover:text-white">
                  <Icon size={18} />{label}
                </button>
              ))}
              
            </nav>
          </div>
          <div className="mt-auto border-t border-slate-800 p-4">
            <button onClick={logout} className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-rose-400 hover:bg-rose-400/10"><LogOut size={18} />Sign out</button>
          </div>
        </aside>

        <main className="min-w-0 flex-1">
          <header className="sticky top-0 z-10 flex h-20 items-center justify-between border-b border-slate-800 bg-[#080E1B]/90 px-5 backdrop-blur-xl sm:px-8">
            <div><p className="text-xs text-slate-500">Administration / Security</p><h2 className="text-sm font-semibold sm:text-base">Role-Based Access Control</h2></div>
            <div className="flex items-center gap-3">
              <button onClick={refresh} className={secondary}><RefreshCw size={15} />Refresh</button>
              <div className="hidden items-center gap-2 border-l border-slate-800 pl-4 sm:flex">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 font-bold">{user?.fullName?.charAt(0) ?? "A"}</div>
                <div><p className="max-w-36 truncate text-sm font-medium">{user?.fullName}</p><p className="text-xs text-slate-500">Super Admin</p></div>
              </div>
            </div>
          </header>

          <div className="mx-auto max-w-[1600px] space-y-6 p-5 sm:p-8">
            <section className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <button onClick={() => navigate("/admin")} className="mb-3 inline-flex items-center gap-2 text-xs text-slate-500 hover:text-cyan-300"><ArrowLeft size={14} />Back to dashboard</button>
                <p className="text-sm text-cyan-300">Security & administration</p>
                <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Access Control</h1>
                <p className="mt-2 text-sm text-slate-400">Manage custom roles, permissions and role assignments.</p>
              </div>
              <div className="flex gap-3">
                <div className={`${panel} px-4 py-3`}><p className="text-xs text-slate-500">Roles</p><p className="mt-1 text-xl font-bold">{roles.length}</p></div>
                <div className={`${panel} px-4 py-3`}><p className="text-xs text-slate-500">Permissions</p><p className="mt-1 text-xl font-bold">{permissions.length}</p></div>
              </div>
            </section>

            {notice && <div className="flex items-center justify-between rounded-xl border border-cyan-400/20 bg-cyan-400/5 px-4 py-3 text-sm text-cyan-200"><span>{notice}</span><button onClick={() => setNotice("")} className="text-slate-400 hover:text-white">Dismiss</button></div>}
            {error && <div className="flex items-center gap-2 rounded-xl border border-rose-500/20 bg-rose-500/10 p-4 text-sm text-rose-300"><AlertCircle size={17} />Could not load RBAC data. Confirm the backend is running and the Admin token is valid.</div>}
            {loading && <div className={`${panel} p-8 text-center text-sm text-slate-400`}>Loading access-control data...</div>}

            {!loading && !error && <>
              <div className="flex flex-wrap gap-2 border-b border-slate-800">
                {([
                  ["roles", "Roles & Permissions", ShieldCheck],
                  ["permissions", "Permission Catalog", KeyRound],
                  ["assignments", "User Assignments", Users],
                ] as const).map(([key, label, Icon]) => (
                  <button key={key} onClick={() => setTab(key)} className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition ${tab === key ? "border-cyan-400 text-cyan-300" : "border-transparent text-slate-500 hover:text-slate-200"}`}><Icon size={16} />{label}</button>
                ))}
              </div>

              {tab === "roles" && <div className="grid gap-5 xl:grid-cols-[minmax(280px,0.8fr)_minmax(0,1.7fr)]">
                <section className={`${panel} p-5`}>
                  <h2 className="font-semibold">Create Role</h2>
                  <p className="mt-1 text-xs text-slate-500">Create additional responsibilities such as HOD or Examination Controller.</p>
                  <form className="mt-5 space-y-3" onSubmit={(e) => { e.preventDefault(); if (roleName.trim()) createRoleMutation.mutate({ name: roleName.trim(), description: roleDescription.trim() }); }}>
                    <input className={field} placeholder="Role name" value={roleName} onChange={(e) => setRoleName(e.target.value)} required />
                    <textarea className={`${field} min-h-24 resize-y`} placeholder="Description (optional)" value={roleDescription} onChange={(e) => setRoleDescription(e.target.value)} />
                    <button className={`${primary} w-full`} disabled={createRoleMutation.isPending}><Plus size={16} />Create role</button>
                  </form>
                  <div className="mt-6 border-t border-slate-800 pt-5">
                    <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">Existing roles</h3>
                    <div className="space-y-2">
                      {roles.map((role) => <button key={role.id} onClick={() => setSelectedRoleId(role.id)} className={`w-full rounded-xl border p-3 text-left transition ${selectedRole?.id === role.id ? "border-cyan-400/40 bg-cyan-400/5" : "border-slate-800 bg-[#0B1423] hover:border-slate-600"}`}>
                        <div className="flex items-center justify-between gap-2"><span className="text-sm font-medium">{role.name}</span><span className={`rounded-full px-2 py-1 text-[10px] ${role.isActive ? "bg-emerald-400/10 text-emerald-300" : "bg-slate-700 text-slate-400"}`}>{role.isActive ? "Active" : "Inactive"}</span></div>
                        <p className="mt-1 text-xs text-slate-500">{role.rolePermissions?.length ?? 0} permissions {role.isSystem ? "· System role" : ""}</p>
                      </button>)}
                      {!roles.length && <p className="text-sm text-slate-500">No roles created yet.</p>}
                    </div>
                  </div>
                </section>
                <section className={`${panel} p-5`}>
                  {selectedRole ? <>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div><p className="text-xs text-cyan-300">ROLE CONFIGURATION</p><h2 className="mt-1 text-xl font-bold">{selectedRole.name}</h2><p className="mt-1 text-xs text-slate-500">{selectedRole.description || "No description provided"}</p></div>
                      {!selectedRole.isSystem && <button onClick={() => { if (window.confirm(`Delete role "${selectedRole.name}"?`)) deleteRoleMutation.mutate(selectedRole.id); }} className="inline-flex items-center gap-2 rounded-lg border border-rose-500/20 px-3 py-2 text-xs text-rose-300 hover:bg-rose-500/10"><Trash2 size={14} />Delete role</button>}
                    </div>
                    <div className="mt-5 flex items-center justify-between gap-3 border-y border-slate-800 py-3"><div><p className="text-sm font-medium">Permission matrix</p><p className="text-xs text-slate-500">Select the permissions this role should have.</p></div><span className="text-xs text-cyan-300">{rolePermissionIds.size} selected</span></div>
                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      {permissions.map((permission) => <label key={permission.id} className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-800 bg-[#0B1423] p-3 hover:border-slate-600">
                        <input type="checkbox" className="mt-0.5 accent-cyan-400" checked={rolePermissionIds.has(permission.id)} onChange={(e) => { const ids = new Set(rolePermissionIds); e.target.checked ? ids.add(permission.id) : ids.delete(permission.id); savePermissionsMutation.mutate({ roleId: selectedRole.id, ids: [...ids] }); }} />
                        <span className="min-w-0"><span className="block text-xs font-semibold text-slate-200">{permission.name}</span><span className="mt-1 block text-[11px] text-slate-500">{permission.description || `${permission.module} · ${permission.action}`}</span></span>
                      </label>)}
                    </div>
                    {savePermissionsMutation.isPending && <p className="mt-3 text-xs text-cyan-300">Saving permissions...</p>}
                  </> : <p className="py-10 text-center text-sm text-slate-500">Create or select a role to configure its permissions.</p>}
                </section>
              </div>}

              {tab === "permissions" && <div className="grid gap-5 xl:grid-cols-[minmax(280px,0.8fr)_minmax(0,1.7fr)]">
                <section className={`${panel} p-5`}>
                  <h2 className="font-semibold">Add Permission</h2><p className="mt-1 text-xs text-slate-500">Permission key is generated as module.action.</p>
                  <form className="mt-5 space-y-3" onSubmit={(e) => { e.preventDefault(); createPermissionMutation.mutate({ module: permissionModule.trim().toLowerCase(), action: permissionAction.trim().toLowerCase(), description: permissionDescription.trim() }); }}>
                    <input className={field} placeholder="Module (e.g. examinations)" value={permissionModule} onChange={(e) => setPermissionModule(e.target.value)} required />
                    <input className={field} placeholder="Action (e.g. schedule)" value={permissionAction} onChange={(e) => setPermissionAction(e.target.value)} required />
                    <textarea className={`${field} min-h-24 resize-y`} placeholder="Description" value={permissionDescription} onChange={(e) => setPermissionDescription(e.target.value)} />
                    <button className={`${primary} w-full`} disabled={createPermissionMutation.isPending}><Plus size={16} />Add permission</button>
                  </form>
                </section>
                <section className={`${panel} overflow-hidden`}>
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 p-5"><div><h2 className="font-semibold">Permission Catalog</h2><p className="mt-1 text-xs text-slate-500">{permissions.length} permissions registered</p></div><div className="relative w-full sm:w-64"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={15}/><input className={`${field} pl-9`} placeholder="Search permissions..." value={search} onChange={(e) => setSearch(e.target.value)} /></div></div>
                  <div className="divide-y divide-slate-800">{filteredPermissions.map((p) => <div key={p.id} className="flex items-center justify-between gap-3 px-5 py-4"><div><p className="text-sm font-medium">{p.name}</p><p className="mt-1 text-xs text-slate-500">{p.description || `${p.module} · ${p.action}`}</p></div><span className="rounded-lg bg-cyan-400/10 px-2.5 py-1 text-[10px] text-cyan-300">ID {p.id}</span></div>)}{!filteredPermissions.length && <p className="p-6 text-center text-sm text-slate-500">No matching permissions.</p>}</div>
                </section>
              </div>}

              {tab === "assignments" && <div className="grid gap-5 xl:grid-cols-[minmax(280px,0.8fr)_minmax(0,1.7fr)]">
                <section className={`${panel} p-5`}>
                  <h2 className="font-semibold">Select User</h2><p className="mt-1 text-xs text-slate-500">Admin accounts are excluded; Super Admin access remains unrestricted.</p>
                  <div className="mt-4 space-y-2">{users.map((u) => <button key={u.id} onClick={() => setSelectedUserId(u.id)} className={`w-full rounded-xl border p-3 text-left ${selectedUser?.id === u.id ? "border-cyan-400/40 bg-cyan-400/5" : "border-slate-800 bg-[#0B1423] hover:border-slate-600"}`}><p className="text-sm font-medium">{u.fullName}</p><p className="mt-1 text-xs text-slate-500">{u.email} · {u.role}</p></button>)}{!users.length && <p className="text-sm text-slate-500">No Faculty or Student accounts found.</p>}</div>
                </section>
                <section className={`${panel} p-5`}>
                  {selectedUser ? <>
                    <p className="text-xs text-cyan-300">USER ROLE ASSIGNMENT</p><h2 className="mt-1 text-xl font-bold">{selectedUser.fullName}</h2><p className="mt-1 text-xs text-slate-500">{selectedUser.email} · Base role: {selectedUser.role}</p>
                    <div className="mt-5 space-y-2">{roles.filter((r) => r.isActive).map((role) => <label key={role.id} className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-800 bg-[#0B1423] p-4"><span><span className="block text-sm font-medium">{role.name}</span><span className="mt-1 block text-xs text-slate-500">{role.description || "Additional access role"}</span></span><input type="checkbox" className="h-4 w-4 accent-cyan-400" checked={userRoleIds.has(role.id)} onChange={(e) => { const ids = new Set(userRoleIds); e.target.checked ? ids.add(role.id) : ids.delete(role.id); saveUserRolesMutation.mutate({ userId: selectedUser.id, ids: [...ids] }); }} /></label>)}</div>
                    {saveUserRolesMutation.isPending && <p className="mt-3 text-xs text-cyan-300">Saving user roles...</p>}
                  </> : <p className="py-10 text-center text-sm text-slate-500">Select a Faculty or Student to assign roles.</p>}
                </section>
              </div>}
            </>}
          </div>
        </main>
      </div>
    </div>
  );
}
