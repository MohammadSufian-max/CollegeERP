
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  OneToMany,
} from 'typeorm'

import { RolePermission } from './RolePermission'

@Entity('permissions')
export class Permission {
  @PrimaryGeneratedColumn()
  id!: number

  @Column({ type: 'varchar', length: 150, unique: true })
  name!: string

  @Column({ type: 'varchar', length: 100 })
  module!: string

  @Column({ type: 'varchar', length: 100 })
  action!: string

  @Column({ type: 'text', nullable: true })
  description!: string | null

  @OneToMany(
    () => RolePermission,
    (rolePermission) => rolePermission.permission
  )
  rolePermissions!: RolePermission[]

  @CreateDateColumn()
  createdAt!: Date
}
