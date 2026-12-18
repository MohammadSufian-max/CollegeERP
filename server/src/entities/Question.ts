
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm'

import { Quiz } from './Quiz'

export enum QuestionType {
  MCQ = 'MCQ',
  TRUE_FALSE = 'TRUE_FALSE',
}

@Entity('questions')
export class Question {
  @PrimaryGeneratedColumn()
  id!: number

  @Column({ type: 'int' })
  quizId!: number

  @ManyToOne(() => Quiz, (quiz) => quiz.questions, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'quizId' })
  quiz!: Quiz

  @Column({ type: 'text' })
  question!: string

  @Column({
    type: 'enum',
    enum: QuestionType,
  })
  questionType!: QuestionType

  @Column({ type: 'varchar', length: 500, nullable: true })
  optionA!: string | null

  @Column({ type: 'varchar', length: 500, nullable: true })
  optionB!: string | null

  @Column({ type: 'varchar', length: 500, nullable: true })
  optionC!: string | null

  @Column({ type: 'varchar', length: 500, nullable: true })
  optionD!: string | null

  @Column({ type: 'varchar', length: 10 })
  correctAnswer!: string

  @Column({ type: 'int' })
  marks!: number

  @Column({ type: 'int', default: 1 })
  sequenceNumber!: number

  @CreateDateColumn()
  createdAt!: Date

  @UpdateDateColumn()
  updatedAt!: Date
}
