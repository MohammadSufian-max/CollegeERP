
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm'

import { Course } from './Course'
import { Lesson } from './Lesson'

@Entity({ name: 'course_modules' })
export class CourseModule {
  @PrimaryGeneratedColumn()
  id!: number

  @Column({ type: 'int' })
  courseId!: number

  @ManyToOne(() => Course, (course) => course.modules, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'courseId' })
  course!: Course

  @Column({ type: 'varchar', length: 200 })
  title!: string

  @Column({ type: 'text', nullable: true })
  description!: string | null

  @Column({ type: 'int', default: 1 })
  sequenceNumber!: number

  @OneToMany(() => Lesson, (lesson) => lesson.module)
  lessons!: Lesson[]

  @CreateDateColumn()
  createdAt!: Date

  @UpdateDateColumn()
  updatedAt!: Date
}
