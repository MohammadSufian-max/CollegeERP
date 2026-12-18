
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
import { Lesson } from './Lesson'

@Entity({ name: 'lesson_progress' })
@Index(['studentId', 'lessonId'], { unique: true })
export class LessonProgress {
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

  @Column({ type: 'int' })
  lessonId!: number

  @ManyToOne(() => Lesson, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'lessonId' })
  lesson!: Lesson

  @Column({ type: 'boolean', default: false })
  isCompleted!: boolean

  @Column({ type: 'datetime', nullable: true })
  completedAt!: Date | null

  @CreateDateColumn()
  createdAt!: Date

  @UpdateDateColumn()
  updatedAt!: Date
}
