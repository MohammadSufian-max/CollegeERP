
import { AppDataSource } from '../config/database'
import { Permission } from '../entities/Permission'

const permissionCatalog = [
  // Dashboard
  { module: 'dashboard', action: 'view', description: 'View dashboard' },

  // Students
  { module: 'students', action: 'view', description: 'View students' },
  { module: 'students', action: 'create', description: 'Create students' },
  { module: 'students', action: 'edit', description: 'Edit students' },
  { module: 'students', action: 'delete', description: 'Delete students' },

  // Faculty
  { module: 'faculty', action: 'view', description: 'View faculty' },
  { module: 'faculty', action: 'create', description: 'Create faculty' },
  { module: 'faculty', action: 'edit', description: 'Edit faculty' },
  { module: 'faculty', action: 'delete', description: 'Delete faculty' },

  // Departments
  { module: 'departments', action: 'view', description: 'View departments' },
  { module: 'departments', action: 'create', description: 'Create departments' },
  { module: 'departments', action: 'edit', description: 'Edit departments' },
  { module: 'departments', action: 'delete', description: 'Delete departments' },

  // Subjects
  { module: 'subjects', action: 'view', description: 'View subjects' },
  { module: 'subjects', action: 'create', description: 'Create subjects' },
  { module: 'subjects', action: 'edit', description: 'Edit subjects' },
  { module: 'subjects', action: 'delete', description: 'Delete subjects' },

  // Faculty subject assignments
  { module: 'faculty_subjects', action: 'view', description: 'View faculty subject assignments' },
  { module: 'faculty_subjects', action: 'assign', description: 'Assign subjects to faculty' },
  { module: 'faculty_subjects', action: 'remove', description: 'Remove faculty subject assignments' },

  // Timetable
  { module: 'timetable', action: 'view', description: 'View timetable' },
  { module: 'timetable', action: 'create', description: 'Create timetable' },
  { module: 'timetable', action: 'edit', description: 'Edit timetable' },
  { module: 'timetable', action: 'delete', description: 'Delete timetable' },

  // Attendance
  { module: 'attendance', action: 'view', description: 'View attendance' },
  { module: 'attendance', action: 'mark', description: 'Mark attendance' },
  { module: 'attendance', action: 'edit', description: 'Edit attendance' },
  { module: 'attendance', action: 'approve', description: 'Approve attendance' },

  // Marks and results
  { module: 'marks', action: 'view', description: 'View marks' },
  { module: 'marks', action: 'create', description: 'Create marks' },
  { module: 'marks', action: 'edit', description: 'Edit marks' },
  { module: 'marks', action: 'approve', description: 'Approve marks' },
  { module: 'marks', action: 'reject', description: 'Reject marks' },
  { module: 'marks', action: 'publish', description: 'Publish results' },

  // Assignments
  { module: 'assignments', action: 'view', description: 'View assignments' },
  { module: 'assignments', action: 'create', description: 'Create assignments' },
  { module: 'assignments', action: 'edit', description: 'Edit assignments' },
  { module: 'assignments', action: 'delete', description: 'Delete assignments' },

  // Reports
  { module: 'reports', action: 'view', description: 'View reports' },
  { module: 'reports', action: 'export', description: 'Export reports' },

  // Roles and permissions
  { module: 'roles', action: 'view', description: 'View roles' },
  { module: 'roles', action: 'create', description: 'Create roles' },
  { module: 'roles', action: 'edit', description: 'Edit roles' },
  { module: 'roles', action: 'delete', description: 'Delete roles' },
  { module: 'roles', action: 'assign', description: 'Assign roles to users' },
  { module: 'permissions', action: 'view', description: 'View permissions' },
  { module: 'permissions', action: 'manage', description: 'Manage role permissions' },
]

export const seedRBACPermissions = async () => {
  const repository = AppDataSource.getRepository(Permission)

  for (const item of permissionCatalog) {
    const name = `${item.module}.${item.action}`

    const existing = await repository.findOne({
      where: { name },
    })

    if (!existing) {
      await repository.save(
        repository.create({
          name,
          module: item.module,
          action: item.action,
          description: item.description,
        })
      )
    }
  }

  console.log(`RBAC permissions seeded: ${permissionCatalog.length}`)
}
