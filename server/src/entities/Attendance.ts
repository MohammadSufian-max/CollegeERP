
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
import { Timetable } from './Timetable';

export enum AttendanceStatus {
  PRESENT = 'PRESENT',
  ABSENT = 'ABSENT',
}

@Entity('attendances')
@Unique(['studentId', 'timetableId', 'lectureDate'])
export class Attendance {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'int' })
  studentId!: number;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'studentId' })
  student!: User;

  @Column({ type: 'int' })
  timetableId!: number;

  @ManyToOne(() => Timetable, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'timetableId' })
  timetable!: Timetable;

  @Column({ type: 'date' })
  lectureDate!: string;

  @Column({
    type: 'enum',
    enum: AttendanceStatus,
  })
  status!: AttendanceStatus;

  @Column({ type: 'int' })
  markedById!: number;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'markedById' })
  markedBy!: User;

  @Column({ type: 'int', nullable: true })
  correctedById!: number | null;

  @ManyToOne(() => User, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'correctedById' })
  correctedBy!: User | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  correctionReason!: string | null;

  @Column({ type: 'datetime', nullable: true })
  correctedAt!: Date | null;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
