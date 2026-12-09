
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  Unique,
  CreateDateColumn,
} from 'typeorm'

import { User } from './User'
import { Role } from './Role'

@Entity('user_role_assignments')
@Unique(['userId', 'roleId'])
export class UserRoleAssignment {
  @PrimaryGeneratedColumn()
  id!: number

  @Column({ type: 'int' })
  userId!: number

  @Column({ type: 'int' })
  roleId!: number

  @ManyToOne(
    () => User,
    (user) => user.roleAssignments,
    { onDelete: 'CASCADE' }
  )
  @JoinColumn({ name: 'userId' })
  user!: User

  @ManyToOne(
    () => Role,
    (role) => role.userAssignments,
    { onDelete: 'CASCADE' }
  )
  @JoinColumn({ name: 'roleId' })
  role!: Role

  @CreateDateColumn()
  assignedAt!: Date
}
