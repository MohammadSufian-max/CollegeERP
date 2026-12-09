
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from 'typeorm'

import { RolePermission } from './RolePermission'
import { UserRoleAssignment } from './UserRoleAssignment'

@Entity('roles')
export class Role {
  @PrimaryGeneratedColumn()
  id!: number

  @Column({ type: 'varchar', length: 100, unique: true })
  name!: string

  @Column({ type: 'text', nullable: true })
  description!: string | null

  @Column({ type: 'boolean', default: false })
  isSystem!: boolean

  @Column({ type: 'boolean', default: true })
  isActive!: boolean

  @OneToMany(
    () => RolePermission,
    (rolePermission) => rolePermission.role
  )
  rolePermissions!: RolePermission[]

  @OneToMany(
    () => UserRoleAssignment,
    (assignment) => assignment.role
  )
  userAssignments!: UserRoleAssignment[]

  @CreateDateColumn()
  createdAt!: Date

  @UpdateDateColumn()
  updatedAt!: Date
}
