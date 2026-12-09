import bcrypt from 'bcrypt';
import { AppDataSource } from '../config/database';
import { User, UserRole } from '../entities/User';

export const syncAdmin = async () => {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password) {
    throw new Error(
      'ADMIN_EMAIL and ADMIN_PASSWORD must be configured in .env'
    );
  }

  if (password.length < 12) {
    throw new Error('Admin password must be at least 12 characters long');
  }

  const userRepository = AppDataSource.getRepository(User);

  const existingAdmin = await userRepository.findOne({
  where: { email },
});

  const hashedPassword = await bcrypt.hash(password, 12);

  if (existingAdmin) {
    existingAdmin.email = email;
    existingAdmin.password = hashedPassword;
    existingAdmin.isActive = true;

    await userRepository.save(existingAdmin);

    console.log('Admin credentials synchronized successfully');
  } else {
    const admin = userRepository.create({
      fullName: 'System Administrator',
      email,
      password: hashedPassword,
      role: UserRole.ADMIN,
      departmentId: null,
      semester: null,
      phone: null,
      enrollmentNo: null,
      isActive: true,
    });

    await userRepository.save(admin);

    console.log('Admin account created successfully');
  }
};