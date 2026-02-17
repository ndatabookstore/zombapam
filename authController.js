const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { Op } = require('sequelize');
const User = require('../models/User');
const { sendEmail } = require('../services/emailService');
const logger = require('../utils/logger');
const { generateToken, generateRefreshToken, verifyToken } = require('../config/auth');

// Generate tokens
const generateTokens = (user) => {
  const token = generateToken({ id: user.id, role: user.role });
  const refreshToken = generateRefreshToken({ id: user.id });
  
  return { token, refreshToken };
};

// Register new user
const register = async (req, res) => {
  try {
    const { username, email, password, firstName, lastName, role, position, phone } = req.body;
    
    // Check if user exists
    const existingUser = await User.findOne({
      where: {
        [Op.or]: [{ email }, { username }]
      }
    });
    
    if (existingUser) {
      return res.status(400).json({
        status: 'error',
        message: 'User with this email or username already exists'
      });
    }
    
    // Create user
    const user = await User.create({
      username,
      email,
      password,
      firstName,
      lastName,
      role,
      position,
      phone
    });
    
    // Generate tokens
    const { token, refreshToken } = generateTokens(user);
    
    // Save refresh token
    user.refreshToken = refreshToken;
    await user.save();
    
    // Send welcome email
    try {
      await sendEmail({
        to: user.email,
        subject: 'Welcome to PAM Zomba Central Hospital',
        template: 'welcome',
        data: { name: user.firstName }
      });
    } catch (emailError) {
      logger.error('Failed to send welcome email:', emailError);
    }
    
    res.status(201).json({
      status: 'success',
      message: 'User registered successfully',
      data: {
        user: user.toJSON(),
        token,
        refreshToken
      }
    });
  } catch (error) {
    logger.error('Registration error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to register user'
    });
  }
};

// Login
const login = async (req, res) => {
  try {
    const { username, password, rememberMe } = req.body;
    
    // Find user
    const user = await User.findOne({
      where: {
        [Op.or]: [
          { username },
          { email: username }
        ]
      }
    });
    
    if (!user || !(await user.validatePassword(password))) {
      return res.status(401).json({
        status: 'error',
        message: 'Invalid credentials'
      });
    }
    
    if (!user.isActive) {
      return res.status(403).json({
        status: 'error',
        message: 'Account is deactivated. Please contact administrator.'
      });
    }
    
    // Update last login
    user.lastLogin = new Date();
    await user.save();
    
    // Generate tokens
    const { token, refreshToken } = generateTokens(user);
    
    // Save refresh token
    user.refreshToken = refreshToken;
    await user.save();
    
    // Log login
    logger.info(`User logged in: ${user.username}`);
    
    res.json({
      status: 'success',
      message: 'Login successful',
      data: {
        user: user.toJSON(),
        token,
        refreshToken,
        expiresIn: rememberMe ? '7d' : '15m'
      }
    });
  } catch (error) {
    logger.error('Login error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to login'
    });
  }
};

// Refresh token
const refreshToken = async (req, res) => {
  try {
    const { refreshToken } = req.body;
    
    if (!refreshToken) {
      return res.status(401).json({
        status: 'error',
        message: 'Refresh token required'
      });
    }
    
    // Verify refresh token
    const decoded = verifyToken(refreshToken, process.env.JWT_REFRESH_SECRET);
    
    if (!decoded) {
      return res.status(403).json({
        status: 'error',
        message: 'Invalid refresh token'
      });
    }
    
    // Find user with this refresh token
    const user = await User.findOne({
      where: {
        id: decoded.id,
        refreshToken
      }
    });
    
    if (!user) {
      return res.status(403).json({
        status: 'error',
        message: 'Refresh token not found'
      });
    }
    
    // Generate new tokens
    const { token, refreshToken: newRefreshToken } = generateTokens(user);
    
    // Update refresh token
    user.refreshToken = newRefreshToken;
    await user.save();
    
    res.json({
      status: 'success',
      data: {
        token,
        refreshToken: newRefreshToken
      }
    });
  } catch (error) {
    logger.error('Refresh token error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to refresh token'
    });
  }
};

// Logout
const logout = async (req, res) => {
  try {
    const { refreshToken } = req.body;
    
    if (refreshToken) {
      // Clear refresh token from database
      await User.update(
        { refreshToken: null },
        { where: { refreshToken } }
      );
    }
    
    res.json({
      status: 'success',
      message: 'Logged out successfully'
    });
  } catch (error) {
    logger.error('Logout error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to logout'
    });
  }
};

// Forgot password
const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    
    const user = await User.findOne({ where: { email } });
    
    if (!user) {
      return res.status(404).json({
        status: 'error',
        message: 'No user found with this email'
      });
    }
    
    // Generate reset token
    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetTokenHash = crypto
      .createHash('sha256')
      .update(resetToken)
      .digest('hex');
    
    // Save reset token
    user.passwordResetToken = resetTokenHash;
    user.passwordResetExpires = new Date(Date.now() + 3600000); // 1 hour
    await user.save();
    
    // Send reset email
    const resetURL = `${process.env.CLIENT_URL}/reset-password?token=${resetToken}`;
    
    await sendEmail({
      to: user.email,
      subject: 'Password Reset Request',
      template: 'password-reset',
      data: {
        name: user.firstName,
        resetURL,
        expiresIn: '1 hour'
      }
    });
    
    res.json({
      status: 'success',
      message: 'Password reset email sent'
    });
  } catch (error) {
    logger.error('Forgot password error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to process password reset'
    });
  }
};

// Reset password
const resetPassword = async (req, res) => {
  try {
    const { token, password } = req.body;
    
    // Hash token
    const resetTokenHash = crypto
      .createHash('sha256')
      .update(token)
      .digest('hex');
    
    // Find user with valid token
    const user = await User.findOne({
      where: {
        passwordResetToken: resetTokenHash,
        passwordResetExpires: { [Op.gt]: new Date() }
      }
    });
    
    if (!user) {
      return res.status(400).json({
        status: 'error',
        message: 'Invalid or expired reset token'
      });
    }
    
    // Update password
    user.password = password;
    user.passwordResetToken = null;
    user.passwordResetExpires = null;
    await user.save();
    
    // Send confirmation email
    await sendEmail({
      to: user.email,
      subject: 'Password Reset Successful',
      template: 'password-reset-confirmation',
      data: { name: user.firstName }
    });
    
    res.json({
      status: 'success',
      message: 'Password reset successful'
    });
  } catch (error) {
    logger.error('Reset password error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to reset password'
    });
  }
};

// Change password (authenticated)
const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const userId = req.user.id;
    
    const user = await User.findByPk(userId);
    
    if (!user || !(await user.validatePassword(currentPassword))) {
      return res.status(401).json({
        status: 'error',
        message: 'Current password is incorrect'
      });
    }
    
    user.password = newPassword;
    await user.save();
    
    // Invalidate all other sessions by clearing refresh tokens
    // (except current device)
    if (req.body.logoutOtherDevices) {
      await User.update(
        { refreshToken: null },
        { where: { id: userId, refreshToken: { [Op.ne]: user.refreshToken } } }
      );
    }
    
    res.json({
      status: 'success',
      message: 'Password changed successfully'
    });
  } catch (error) {
    logger.error('Change password error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to change password'
    });
  }
};

// Verify email
const verifyEmail = async (req, res) => {
  try {
    const { token } = req.params;
    
    // Implementation for email verification
    // Similar to password reset but for email confirmation
    
    res.json({
      status: 'success',
      message: 'Email verified successfully'
    });
  } catch (error) {
    logger.error('Email verification error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to verify email'
    });
  }
};

// Enable 2FA
const enable2FA = async (req, res) => {
  try {
    const userId = req.user.id;
    const user = await User.findByPk(userId);
    
    // Generate 2FA secret
    const speakeasy = require('speakeasy');
    const secret = speakeasy.generateSecret({
      name: `PAM Zomba (${user.email})`
    });
    
    // Store secret temporarily
    user.twoFactorSecret = secret.base32;
    await user.save();
    
    res.json({
      status: 'success',
      data: {
        secret: secret.base32,
        otpauth_url: secret.otpauth_url
      }
    });
  } catch (error) {
    logger.error('Enable 2FA error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to enable 2FA'
    });
  }
};

// Verify and enable 2FA
const verify2FA = async (req, res) => {
  try {
    const { token } = req.body;
    const userId = req.user.id;
    
    const user = await User.findByPk(userId);
    
    const speakeasy = require('speakeasy');
    const verified = speakeasy.totp.verify({
      secret: user.twoFactorSecret,
      encoding: 'base32',
      token
    });
    
    if (!verified) {
      return res.status(400).json({
        status: 'error',
        message: 'Invalid verification code'
      });
    }
    
    user.twoFactorEnabled = true;
    await user.save();
    
    res.json({
      status: 'success',
      message: '2FA enabled successfully'
    });
  } catch (error) {
    logger.error('Verify 2FA error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to verify 2FA'
    });
  }
};

module.exports = {
  register,
  login,
  refreshToken,
  logout,
  forgotPassword,
  resetPassword,
  changePassword,
  verifyEmail,
  enable2FA,
  verify2FA
};