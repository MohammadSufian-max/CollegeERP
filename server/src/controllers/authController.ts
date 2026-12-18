
import { Request, Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import {
  AuthServiceError,
  loginService,
  getCurrentUserService,
  changePasswordService,
} from '../services/authService';

// LOGIN CONTROLLER
export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required',
      });
    }

    const result = await loginService(email, password);

    return res.status(200).json({
      success: true,
      message: 'Login successful',
      token: result.token,
      user: result.user,
    });
  } catch (error) {
    if (error instanceof AuthServiceError) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }

    console.error('Login error:', error);

    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
};

// GET CURRENT USER CONTROLLER
export const getCurrentUser = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const user = await getCurrentUserService(req.user!.id);

    return res.status(200).json({
      success: true,
      user,
    });
  } catch (error) {
    if (error instanceof AuthServiceError) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }

    console.error('Current user error:', error);

    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
};


// CHANGE PASSWORD CONTROLLER
export const changePassword = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Current password and new password are required",
      });
    }

    if (typeof currentPassword !== "string" ||
        typeof newPassword !== "string") {
      return res.status(400).json({
        success: false,
        message: "Invalid password format",
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: "New password must be at least 8 characters long",
      });
    }

    await changePasswordService(
      req.user!.id,
      currentPassword,
      newPassword
    );

    return res.status(200).json({
      success: true,
      message: "Password changed successfully",
    });
  } catch (error) {
    if (error instanceof AuthServiceError) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }

    console.error("Change password error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};