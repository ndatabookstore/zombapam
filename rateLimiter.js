const rateLimit = require('express-rate-limit');
const RedisStore = require('rate-limit-redis');
const Redis = require('ioredis');

// Create Redis client if in production
let client;
if (process.env.NODE_ENV === 'production') {
  client = new Redis({
    host: process.env.REDIS_HOST || 'localhost',
    port: process.env.REDIS_PORT || 6379,
    password: process.env.REDIS_PASSWORD
  });
}

// General API rate limiter
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  message: {
    status: 'error',
    message: 'Too many requests from this IP, please try again after 15 minutes'
  },
  standardHeaders: true,
  legacyHeaders: false,
  store: client ? new RedisStore({
    client,
    prefix: 'rl:api:'
  }) : undefined
});

// Stricter limiter for auth endpoints
const authLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 5, // Limit each IP to 5 failed attempts per hour
  skipSuccessfulRequests: true,
  message: {
    status: 'error',
    message: 'Too many failed login attempts. Please try again after an hour'
  },
  keyGenerator: (req) => {
    // Use both IP and username to prevent brute force
    return `${req.ip}-${req.body.username || ''}`;
  },
  store: client ? new RedisStore({
    client,
    prefix: 'rl:auth:'
  }) : undefined
});

// Limiter for file uploads
const uploadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 10, // Limit each IP to 10 uploads per hour
  message: {
    status: 'error',
    message: 'Upload limit reached. Please try again later'
  },
  store: client ? new RedisStore({
    client,
    prefix: 'rl:upload:'
  }) : undefined
});

// Limiter for chat messages
const chatLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 30, // Limit each user to 30 messages per minute
  message: {
    status: 'error',
    message: 'Message limit reached. Please slow down'
  },
  keyGenerator: (req) => {
    return req.user ? req.user.id : req.ip;
  },
  store: client ? new RedisStore({
    client,
    prefix: 'rl:chat:'
  }) : undefined
});

module.exports = {
  apiLimiter,
  authLimiter,
  uploadLimiter,
  chatLimiter
};