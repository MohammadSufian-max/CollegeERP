
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm'

import { Course } from './Course'
import { CourseModule } from './CourseModule'

export enum LessonType {
  VIDEO = 'VIDEO',
  PDF = 'PDF',
  TEXT = 'TEXT',
}

@Entity({ name: 'lessons' })
export class Lesson {
  @PrimaryGeneratedColumn()
  id!: number

  @Column({ type: 'int' })
  courseId!: number

  @ManyToOne(() => Course, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'courseId' })
  course!: Course

  @Column({ type: 'int' })
  moduleId!: number

  @ManyToOne(() => CourseModule, (module) => module.lessons, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'moduleId' })
  module!: CourseModule

  @Column({ type: 'varchar', length: 200 })
  title!: string

  @Column({
    type: 'enum',
    enum: LessonType,
  })
  lessonType!: LessonType

  @Column({ type: 'varchar', length: 1000, nullable: true })
  contentUrl!: string | null

  @Column({ type: 'longtext', nullable: true })
  textContent!: string | null

  @Column({ type: 'text', nullable: true })
  description!: string | null

  @Column({ type: 'int', default: 0 })
  duration!: number

  @Column({ type: 'int', default: 1 })
  sequenceNumber!: number

  @CreateDateColumn()
  createdAt!: Date

  @UpdateDateColumn()
  updatedAt!: Date
}
