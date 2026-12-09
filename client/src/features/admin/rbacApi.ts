import api from "@/api/axios";

export interface RBACPermission {
  id: number;
  name: string;
  module: string;
  action: string;
  description?: string | null;
}

export interface RBACRole {
  id: number;
  name: string;
  description?: string | null;
  isSystem: boolean;
  isActive: boolean;
  rolePermissions?: Array<{
    id: number;
    permission: RBACPermission;
  }>;
}

export interface RBACUser {
  id: number;
  fullName: string;
  email: string;
  role: "ADMIN" | "FACULTY" | "STUDENT";
  isActive: boolean;
  roleAssignments?: Array<{ role: RBACRole }>;
}

export const rbacApi = {
getPermissions: async () => {
  const { data } = await api.get("/rbac/permissions");

  return Array.isArray(data.data)
    ? data.data
    : data.permissions ?? [];
},

getRoles: async () => {
  const { data } = await api.get("/rbac/roles");

  return Array.isArray(data.data)
    ? data.data
    : data.roles ?? [];
},

getUsers: async () => {
  const { data } = await api.get("/admin/users");

  return Array.isArray(data.data)
    ? data.data
    : data.users ?? [];
},
  createRole: async (payload: { name: string; description: string }) =>
    (await api.post("/rbac/roles", payload)).data,
  updateRole: async (id: number, payload: { name: string; description: string; isActive: boolean }) =>
    (await api.patch(`/rbac/roles/${id}`, payload)).data,
  deleteRole: async (id: number) => (await api.delete(`/rbac/roles/${id}`)).data,
  createPermission: async (payload: { module: string; action: string; description: string }) =>
    (await api.post("/rbac/permissions", payload)).data,
  updateRolePermissions: async (roleId: number, permissionIds: number[]) =>
    (await api.put(`/rbac/roles/${roleId}/permissions`, { permissionIds })).data,
  updateUserRoles: async (userId: number, roleIds: number[]) =>
    (await api.put(`/rbac/users/${userId}/roles`, { roleIds })).data,
};
