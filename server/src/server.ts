
import 'reflect-metadata'
import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'

import { AppDataSource } from './config/database'
import attendanceRoutes from './routes/attendanceRoutes'
import authRoutes from './routes/authRoutes'
import adminRoutes from './routes/adminRoutes'
import departmentRoutes from './routes/departmentRoutes'
import subjectRoutes from './routes/subjectRoutes'
import facultySubjectRoutes from './routes/facultySubjectRoutes'
import facultyRoutes from './routes/facultyRoutes'
import timetableRoutes from './routes/timetableRoutes'
import studentRoutes from './routes/studentRoutes'
import marksRoutes from './routes/marksRoutes'
import { syncAdmin } from './utils/syncAdmin'
import { seedRBACPermissions } from './scripts/seedRBACPermissions'
import rbacRoutes from './routes/rbacRoutes'
import courseRoutes from './routes/courseRoutes'
import courseModuleRoutes from './routes/courseModuleRoutes'
import lessonRoutes from './routes/lessonRoutes'
import enrollmentRoutes from './routes/enrollmentRoutes'
import quizRoutes from './routes/quizRoutes'
import questionRoutes from './routes/questionRoutes'
import studentQuizRoutes from './routes/studentQuizRoutes'

dotenv.config()

const app = express()

const allowedOrigins = [
  "http://localhost:5173",
  "https://college-erp-xi-three.vercel.app",
];

app.use(
  cors({
    origin: allowedOrigins,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(express.json())


app.use('/api/auth', authRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api/departments', departmentRoutes)
app.use('/api/subjects', subjectRoutes)
app.use('/api/admin/faculty-subjects', facultySubjectRoutes)
app.use('/api/faculty', facultyRoutes)
app.use('/api/admin/timetables', timetableRoutes)
app.use('/api/student', studentRoutes)
app.use('/api/attendance', attendanceRoutes)
app.use('/api/admin/marks', marksRoutes)
app.use('/api/rbac', rbacRoutes)

app.use('/api/courses', courseRoutes)
app.use('/api', courseModuleRoutes)
app.use('/api', lessonRoutes)
app.use('/api/student/learning', enrollmentRoutes)
app.use('/api', quizRoutes)
app.use('/api', questionRoutes)
app.use('/api/student', studentQuizRoutes)


app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'College ERP API is running',
  })
})

const PORT = process.env.PORT || 5000

AppDataSource.initialize()
  .then(async () => {
    console.log('MySQL connected successfully!')

    await seedRBACPermissions()
    await syncAdmin()

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`)
    })
  })
  .catch((error) => {
    console.error('Server initialization failed:', error)
    process.exit(1)
  })
