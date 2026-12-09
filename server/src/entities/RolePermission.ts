
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  Unique,
} from 'typeorm'

import { Role } from './Role'
import { Permission } from './Permission'

@Entity('role_permissions')
@Unique(['roleId', 'permissionId'])
export class RolePermission {
  @PrimaryGeneratedColumn()
  id!: number

  @Column({ type: 'int' })
  roleId!: number

  @Column({ type: 'int' })
  permissionId!: number

  @ManyToOne(
    () => Role,
    (role) => role.rolePermissions,
    { onDelete: 'CASCADE' }
  )
  @JoinColumn({ name: 'roleId' })
  role!: Role

  @ManyToOne(
    () => Permission,
    (permission) => permission.rolePermissions,
    { onDelete: 'CASCADE' }
  )
  @JoinColumn({ name: 'permissionId' })
  permission!: Permission
}
