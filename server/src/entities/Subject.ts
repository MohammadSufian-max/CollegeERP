
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm'
import { Department } from './Department'
import { FacultySubject } from './FacultySubject'

@Entity({ name: 'subjects' })
export class Subject {
  @PrimaryGeneratedColumn()
  id!: number

  @Column({ type: 'varchar', length: 150 })
  name!: string

  @Column({ type: 'varchar', length: 30, unique: true })
  code!: string

  @Column({ type: 'int', default: 3 })
  credits!: number

  @Column({ type: 'int' })
  semester!: number

  @Column({ type: 'int' })
departmentId!: number

  @ManyToOne(() => Department, (department) => department.subjects, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'departmentId' })
  department!: Department

  @Column({ type: 'boolean', default: true })
  isActive!: boolean

  @CreateDateColumn()
  createdAt!: Date

  @OneToMany(
  () => FacultySubject,
  (facultySubject) => facultySubject.subject
)
facultySubjects!: FacultySubject[]
}
