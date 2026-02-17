const { validationResult } = require('express-validator');
const logger = require('../utils/logger');

// Validate request
const validate = (req, res, next) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    const formattedErrors = errors.array().map(err => ({
      field: err.param,
      message: err.msg
    }));
    
    logger.debug('Validation errors:', formattedErrors);
    
    return res.status(400).json({
      status: 'error',
      message: 'Validation failed',
      errors: formattedErrors
    });
  }
  
  next();
};

// Validate MongoDB ID
const validateObjectId = (id) => {
  const regex = /^[0-9a-fA-F]{24}$/;
  return regex.test(id);
};

// Validate email
const validateEmail = (email) => {
  const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return regex.test(email);
};

// Validate phone number (Malawi)
const validateMalawiPhone = (phone) => {
  const regex = /^(?:\+265|0)[1-9]\d{7}$/;
  return regex.test(phone.replace(/\s/g, ''));
};

// Validate password strength
const validatePassword = (password) => {
  const minLength = 8;
  const hasLetter = /[A-Za-z]/.test(password);
  const hasNumber = /\d/.test(password);
  const hasSpecial = /[!@#$%^&*(),.?":{}|<>]/.test(password);
  
  return {
    isValid: password.length >= minLength && hasLetter && hasNumber,
    errors: {
      minLength: password.length < minLength,
      hasLetter: !hasLetter,
      hasNumber: !hasNumber,
      hasSpecial: !hasSpecial
    }
  };
};

// Validate date range
const validateDateRange = (startDate, endDate, maxDays = 365) => {
  const start = new Date(startDate);
  const end = new Date(endDate);
  
  if (isNaN(start.getTime()) || isNaN(end.getTime())) {
    return { isValid: false, error: 'Invalid dates' };
  }
  
  if (start > end) {
    return { isValid: false, error: 'Start date must be before end date' };
  }
  
  const diffDays = Math.ceil((end - start) / (1000 * 60 * 60 * 24));
  
  if (diffDays > maxDays) {
    return { isValid: false, error: `Date range cannot exceed ${maxDays} days` };
  }
  
  return { isValid: true };
};

// Validate file
const validateFile = (file, allowedTypes, maxSize) => {
  if (!file) {
    return { isValid: false, error: 'No file provided' };
  }
  
  if (!allowedTypes.includes(file.mimetype)) {
    return { isValid: false, error: 'File type not allowed' };
  }
  
  if (file.size > maxSize) {
    return { isValid: false, error: `File size exceeds ${maxSize / 1024 / 1024}MB` };
  }
  
  return { isValid: true };
};

// Validate JSON
const validateJSON = (str) => {
  try {
    JSON.parse(str);
    return true;
  } catch (error) {
    return false;
  }
};

// Sanitize input
const sanitizeInput = (input) => {
  if (typeof input !== 'string') return input;
  
  return input
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;');
};

module.exports = {
  validate,
  validateObjectId,
  validateEmail,
  validateMalawiPhone,
  validatePassword,
  validateDateRange,
  validateFile,
  validateJSON,
  sanitizeInput
};