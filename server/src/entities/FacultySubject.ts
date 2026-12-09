
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  Unique,
} from 'typeorm'

import { User } from './User'
import { Subject } from './Subject'

@Entity('faculty_subjects')
@Unique(['facultyId', 'subjectId'])
export class FacultySubject {
  @PrimaryGeneratedColumn()
  id!: number

  @Column({ type: 'int' })
  facultyId!: number

  @Column({ type: 'int' })
  subjectId!: number

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'facultyId' })
  faculty!: User

  @ManyToOne(() => Subject, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'subjectId' })
  subject!: Subject

  @CreateDateColumn()
  assignedAt!: Date
}
