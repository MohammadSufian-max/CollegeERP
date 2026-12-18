
import { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'
import { UserRole } from '../entities/User'

export interface AuthRequest extends Request {
  user?: {
    id: number
    role: UserRole
  }
}

export const authenticate = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const authHeader = req.headers.authorization

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Authentication token is required',
      })
    }

    const token = authHeader.split(' ')[1]
    const secret = process.env.JWT_SECRET

    if (!secret) {
      throw new Error('JWT_SECRET is not configured')
    }

const decoded = jwt.verify(token, secret) as {
  id: number
  role: UserRole
}

// Temporary debugging
console.log('JWT DECODED:', {
  id: decoded.id,
  role: decoded.role,
})

req.user = {
  id: decoded.id,
  role: decoded.role,
}

next()

  } catch {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired token',
    })
  }
}

export const authorize = (...roles: UserRole[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {

    console.log('AUTHORIZATION CHECK:', {
  method: req.method,
  path: req.originalUrl,
  user: req.user,
  allowedRoles: roles,
})

    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to access this resource',
      })
    }

    next()
  }
}
