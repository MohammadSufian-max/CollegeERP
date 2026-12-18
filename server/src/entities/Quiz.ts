
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToMany,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm'

import { Course } from './Course'
import { CourseModule } from './CourseModule'
import { Question } from './Question'

export enum QuizStatus {
  DRAFT = 'DRAFT',
  PUBLISHED = 'PUBLISHED',
}

@Entity('quizzes')
export class Quiz {
  @PrimaryGeneratedColumn()
  id!: number

  @Column({ type: 'int' })
  courseId!: number

  @ManyToOne(() => Course, (course) => course.id, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'courseId' })
  course!: Course

  @Column({ type: 'int', nullable: true })
  moduleId!: number | null

  @ManyToOne(() => CourseModule, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'moduleId' })
  module!: CourseModule | null

  @Column({ type: 'varchar', length: 255 })
  title!: string

  @Column({ type: 'text', nullable: true })
  description!: string | null

  @Column({ type: 'int' })
  duration!: number

  @Column({ type: 'int', default: 0 })
  totalMarks!: number

  @Column({ type: 'int' })
  passingMarks!: number

  @Column({
    type: 'enum',
    enum: QuizStatus,
    default: QuizStatus.DRAFT,
  })
  status!: QuizStatus

  @OneToMany(() => Question, (question) => question.quiz)
  questions!: Question[]

  @CreateDateColumn()
  createdAt!: Date

  @UpdateDateColumn()
  updatedAt!: Date
}
