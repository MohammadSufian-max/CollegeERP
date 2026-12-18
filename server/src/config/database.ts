
import 'reflect-metadata'
import { DataSource } from 'typeorm'
import dotenv from 'dotenv'

import { User } from '../entities/User'
import { Department } from '../entities/Department'
import { Subject } from '../entities/Subject'
import { FacultySubject } from '../entities/FacultySubject'
import { Timetable } from '../entities/Timetable'
import { Attendance } from '../entities/Attendance'
import { Marks } from '../entities/Marks'
import { Role } from '../entities/Role'
import { Permission } from '../entities/Permission'
import { RolePermission } from '../entities/RolePermission'
import { StudyMaterial } from '../entities/StudyMaterial'
import { UserRoleAssignment } from '../entities/UserRoleAssignment'
import { Course } from '../entities/Course'
import { CourseModule } from '../entities/CourseModule'
import { Lesson } from '../entities/Lesson'
import { Enrollment } from '../entities/Enrollment'
import { LessonProgress } from '../entities/LessonProgress'
import { Quiz } from '../entities/Quiz'
import { Question } from '../entities/Question'
import { QuizAttempt } from '../entities/QuizAttempt'
import { QuizAnswer } from '../entities/QuizAnswer'

dotenv.config()

export const AppDataSource = new DataSource({
  type: 'mysql',
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 4000,
  username: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_DATABASE,

  ssl: {
    minVersion: 'TLSv1.2',
  },

  extra: {
    connectionLimit: 5,
    waitForConnections: true,
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 10000,
    connectTimeout: 20000,
    maxIdle: 2,
    idleTimeout: 60000,
  },

entities: [
  User,
  Department,
  Subject,
  FacultySubject,
  Timetable,
  Attendance,
  Quiz,
Question,
QuizAttempt,
QuizAnswer,
  Marks,
  Role,
  Permission,
  RolePermission,
  UserRoleAssignment,
  StudyMaterial,
  Course,
  CourseModule,
  Lesson,
  Enrollment,
LessonProgress,
],

  synchronize: false,
  logging: false,
})
