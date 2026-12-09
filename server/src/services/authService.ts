
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { AppDataSource } from '../config/database';
import { User } from '../entities/User';

export class AuthServiceError extends Error {
  constructor(
    message: string,
    public statusCode: number = 400
  ) {
    super(message);
    this.name = 'AuthServiceError';
  }
}

const userRepository = () => AppDataSource.getRepository(User);

// LOGIN SERVICE
export const loginService = async (
  email: string,
  password: string
) => {
  const normalizedEmail = email.trim().toLowerCase();

  const user = await userRepository().findOne({
    where: { email: normalizedEmail },
  });

  if (!user || !user.isActive) {
    throw new AuthServiceError(
      'Invalid email or password',
      401
    );
  }

  const isPasswordValid = await bcrypt.compare(
    password,
    user.password
  );

  if (!isPasswordValid) {
    throw new AuthServiceError(
      'Invalid email or password',
      401
    );
  }

  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error('JWT_SECRET is not configured');
  }

  const token = jwt.sign(
    { id: user.id, role: user.role },
    secret,
    { expiresIn: '1d' }
  );

  console.log("LOGIN USER DATA:", {
  id: user.id,
  fullName: user.fullName,
  phone: user.phone,
  enrollmentNo: user.enrollmentNo,
  departmentId: user.departmentId,
  semester: user.semester,
  createdAt: user.createdAt,
  isActive: user.isActive,
});

return {
  token,
  user: {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    phone: user.phone,
    enrollmentNo: user.enrollmentNo,
    departmentId: user.departmentId,
    semester: user.semester,
    createdAt: user.createdAt,
  },
};
};

// GET CURRENT USER SERVICE
export const getCurrentUserService = async (userId: number) => {
  const user = await userRepository().findOne({
    where: { id: userId },
    select: {
      id: true,
      fullName: true,
      email: true,
      role: true,
      isActive: true,
      phone: true,
      enrollmentNo: true,
      departmentId: true,
      semester: true,
      createdAt: true,
    },
  });

  if (!user || !user.isActive) {
    throw new AuthServiceError('User not found or inactive', 404);
  }

  return user;
};