
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
  Unique,
} from 'typeorm'

import { QuizAttempt } from './QuizAttempt'
import { Question } from './Question'

@Entity('quiz_answers')
@Unique(['attemptId', 'questionId'])
export class QuizAnswer {
  @PrimaryGeneratedColumn()
  id!: number

  @Column({ type: 'int' })
  attemptId!: number

  @ManyToOne(() => QuizAttempt, (attempt) => attempt.answers, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'attemptId' })
  attempt!: QuizAttempt

  @Column({ type: 'int' })
  questionId!: number

  @ManyToOne(() => Question, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'questionId' })
  question!: Question

  @Column({ type: 'varchar', length: 255 })
  selectedAnswer!: string

  @Column({ type: 'boolean', default: false })
  isCorrect!: boolean

  @Column({ type: 'int', default: 0 })
  marksAwarded!: number

  @CreateDateColumn()
  createdAt!: Date

  @UpdateDateColumn()
  updatedAt!: Date
}
