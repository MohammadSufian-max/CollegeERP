
import 'reflect-metadata'
import dotenv from 'dotenv'
import bcrypt from 'bcrypt'
import { AppDataSource } from '../config/database'
import { User, UserRole } from '../entities/User'

dotenv.config()

const seedAdmin = async () => {
  try {
    await AppDataSource.initialize()

    const email = process.env.ADMIN_EMAIL
    const password = process.env.ADMIN_PASSWORD

    if (!email || !password) {
      throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD are required')
    }

    const repository = AppDataSource.getRepository(User)

    const existingAdmin = await repository.findOne({
      where: { email: email.toLowerCase() },
    })

    if (existingAdmin) {
      console.log('Admin account already exists')
      return
    }

    const hashedPassword = await bcrypt.hash(password, 12)

    const admin = repository.create({
      fullName: 'System Administrator',
      email: email.toLowerCase(),
      password: hashedPassword,
      role: UserRole.ADMIN,
      isActive: true,
    })

    await repository.save(admin)

    console.log('Initial Admin account created successfully')
  } catch (error) {
    console.error('Admin seed failed:', error)
    process.exitCode = 1
  } finally {
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy()
    }
  }
}

seedAdmin()
