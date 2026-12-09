
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  OneToMany,
} from 'typeorm'

import { Department } from './Department'
import { FacultySubject } from './FacultySubject'
import { UserRoleAssignment } from './UserRoleAssignment'

export enum UserRole {
  ADMIN = 'ADMIN',
  FACULTY = 'FACULTY',
  STUDENT = 'STUDENT',
}

@Entity({ name: 'users' })
export class User {
  @PrimaryGeneratedColumn()
  id!: number

  @Column({ type: 'varchar', length: 100 })
  fullName!: string

  @Column({ type: 'varchar', length: 150, unique: true })
  email!: string

  @Column({ type: 'varchar', length: 255 })
  password!: string

  @Column({
    type: 'enum',
    enum: UserRole,
    default: UserRole.STUDENT,
  })
  role!: UserRole

  @Column({ type: 'int', nullable: true })
  departmentId!: number | null

  @ManyToOne(() => Department, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'departmentId' })
  department!: Department | null

  @Column({ type: 'int', nullable: true })
  semester!: number | null

    @Column({ type: 'varchar', length: 20, nullable: true })
  phone!: string | null

  @Column({ type: 'varchar', length: 50, nullable: true, unique: true })
  enrollmentNo!: string | null

  @Column({ type: 'boolean', default: true })
  isActive!: boolean

  @CreateDateColumn()
  createdAt!: Date

  @UpdateDateColumn()
  updatedAt!: Date

  @OneToMany(
  () => FacultySubject,
  (facultySubject) => facultySubject.faculty
)
facultySubjects!: FacultySubject[]

@OneToMany(
  () => UserRoleAssignment,
  (assignment) => assignment.user
)
roleAssignments!: UserRoleAssignment[]
}
