
import 'reflect-metadata'
import { DataSource } from 'typeorm'
import dotenv from 'dotenv'

import { User } from '../entities/User'
import { Department } from '../entities/Department'
import { Subject } from '../entities/Subject'
import { FacultySubject } from '../entities/FacultySubject'
import { Timetable } from '../entities/Timetable';
import { Attendance } from '../entities/Attendance';
import { Marks } from '../entities/Marks';
import { Role } from '../entities/Role'
import { Permission } from '../entities/Permission'
import { RolePermission } from '../entities/RolePermission'
import { UserRoleAssignment } from '../entities/UserRoleAssignment'

dotenv.config()

export const AppDataSource = new DataSource({
  type: 'mysql',
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 3306,
  username: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_DATABASE,

entities: [
  User,
  Department,
  Marks,
  Subject,
  FacultySubject,
  Timetable,
  Attendance,

  // RBAC entities
  Role,
  Permission,
  RolePermission,
  UserRoleAssignment,
],

  synchronize: true,
  logging: false,
})
