
import { Router } from 'express'
import {
  login,
  getCurrentUser,
  changePassword,
} from '../controllers/authController'
import { authenticate } from '../middleware/authMiddleware'

const router = Router()

router.post('/login', login)
router.get('/me', authenticate, getCurrentUser)
router.post('/change-password', authenticate, changePassword)

export default router
