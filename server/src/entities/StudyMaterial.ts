
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm'

import { User } from './User'
import { Subject } from './Subject'

@Entity({ name: 'study_materials' })
export class StudyMaterial {
  @PrimaryGeneratedColumn()
  id!: number

  @Column({ type: 'varchar', length: 150 })
  title!: string

  @Column({ type: 'text', nullable: true })
  description!: string | null

  @Column({ type: 'varchar', length: 255 })
  fileName!: string

  @Column({ type: 'varchar', length: 100 })
  mimeType!: string

  @Column({ type: 'int' })
  fileSize!: number

  @Column({ type: 'mediumblob' })
  fileData!: Buffer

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
  createdAt!: Date
}
