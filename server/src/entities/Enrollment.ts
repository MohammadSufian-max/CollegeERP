
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm'

import { User } from './User'
import { Course } from './Course'

export enum EnrollmentStatus {
  ACTIVE = 'ACTIVE',
  COMPLETED = 'COMPLETED',
}

@Entity({ name: 'enrollments' })
@Index(['studentId', 'courseId'])
export class Enrollment {
  @PrimaryGeneratedColumn()
  id!: number

  @Column({ type: 'int' })
  studentId!: number

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'studentId' })
  student!: User

  @Column({ type: 'int' })
  courseId!: number

  @ManyToOne(() => Course, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'courseId' })
  course!: Course

  @Column({
    type: 'enum',
    enum: EnrollmentStatus,
    default: EnrollmentStatus.ACTIVE,
  })
  status!: EnrollmentStatus

  @CreateDateColumn()
  enrolledAt!: Date

  @UpdateDateColumn()
  updatedAt!: Date
}
