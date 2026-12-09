
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  OneToMany,
} from 'typeorm'
import { Subject } from './Subject'

@Entity({ name: 'departments' })
export class Department {
  @PrimaryGeneratedColumn()
  id!: number

  @Column({ type: 'varchar', length: 100, unique: true })
  name!: string

  @Column({ type: 'varchar', length: 20, unique: true })
  code!: string

  @Column({ type: 'text', nullable: true })
  description!: string | null

  @Column({ type: 'boolean', default: true })
  isActive!: boolean

  @OneToMany(
  () => Subject,
  (subject: Subject) => subject.department
)
subjects!: Subject[]

  @CreateDateColumn()
  createdAt!: Date
}
