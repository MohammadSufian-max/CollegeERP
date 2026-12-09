
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
  Unique,
} from 'typeorm';

import { User } from './User';
import { Subject } from './Subject';

export enum AssessmentType {
  INTERNAL = 'INTERNAL',
  MID_TERM = 'MID_TERM',
  END_TERM = 'END_TERM',
  ASSIGNMENT = 'ASSIGNMENT',
  PRACTICAL = 'PRACTICAL',
}

export enum MarksStatus {
  DRAFT = 'DRAFT',
  SUBMITTED = 'SUBMITTED',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
}

@Entity('marks')
@Unique(['studentId', 'subjectId', 'assessmentName'])
export class Marks {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'int' })
  studentId!: number;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'studentId' })
  student!: User;

  @Column({ type: 'int' })
  subjectId!: number;

  @ManyToOne(() => Subject, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'subjectId' })
  subject!: Subject;

  @Column({ type: 'int' })
  facultyId!: number;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'facultyId' })
  faculty!: User;

  @Column({ type: 'varchar', length: 100 })
  assessmentName!: string;

  @Column({
    type: 'enum',
    enum: AssessmentType,
  })
  assessmentType!: AssessmentType;

  @Column({ type: 'decimal', precision: 6, scale: 2 })
  maxMarks!: number;

  @Column({ type: 'decimal', precision: 6, scale: 2 })
  obtainedMarks!: number;

  @Column({
    type: 'enum',
    enum: MarksStatus,
    default: MarksStatus.DRAFT,
  })
  status!: MarksStatus;

  @Column({ type: 'int', nullable: true })
  reviewedById!: number | null;

  @ManyToOne(() => User, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'reviewedById' })
  reviewedBy!: User | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  reviewRemarks!: string | null;

  @Column({ type: 'datetime', nullable: true })
  submittedAt!: Date | null;

  @Column({ type: 'datetime', nullable: true })
  reviewedAt!: Date | null;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
