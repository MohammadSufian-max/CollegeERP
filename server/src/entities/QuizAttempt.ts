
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

import { User } from './User'
import { Quiz } from './Quiz'
import { QuizAnswer } from './QuizAnswer'

export enum AttemptStatus {
  IN_PROGRESS = 'IN_PROGRESS',
  SUBMITTED = 'SUBMITTED',
  EVALUATED = 'EVALUATED',
}

export enum AttemptResult {
  PASS = 'PASS',
  FAIL = 'FAIL',
}

@Entity('quiz_attempts')
export class QuizAttempt {
  @PrimaryGeneratedColumn()
  id!: number

  @Column({ type: 'int' })
  studentId!: number

  @ManyToOne(() => User)
  @JoinColumn({ name: 'studentId' })
  student!: User

  @Column({ type: 'int' })
  quizId!: number

  @ManyToOne(() => Quiz, (quiz) => quiz.id)
  @JoinColumn({ name: 'quizId' })
  quiz!: Quiz

  @Column({ type: 'datetime' })
  startedAt!: Date

  @Column({ type: 'datetime', nullable: true })
  submittedAt!: Date | null

  @Column({ type: 'int' })
  totalMarks!: number

  @Column({ type: 'int', default: 0 })
  obtainedMarks!: number

  @Column({
    type: 'enum',
    enum: AttemptResult,
    nullable: true,
  })
  result!: AttemptResult | null

  @Column({
    type: 'enum',
    enum: AttemptStatus,
    default: AttemptStatus.IN_PROGRESS,
  })
  status!: AttemptStatus

  @OneToMany(() => QuizAnswer, (answer) => answer.attempt)
  answers!: QuizAnswer[]

  @CreateDateColumn()
  createdAt!: Date

  @UpdateDateColumn()
  updatedAt!: Date
}
