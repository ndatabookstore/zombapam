// User roles
const USER_ROLES = {
  HEAD: 'head',
  SENIOR: 'senior',
  TECHNICIAN: 'technician',
  INTERN: 'intern'
};

// Equipment status
const EQUIPMENT_STATUS = {
  OPERATIONAL: 'operational',
  MAINTENANCE: 'maintenance',
  OUT_OF_SERVICE: 'out-of-service',
  RETIRED: 'retired'
};

// Equipment condition
const EQUIPMENT_CONDITION = {
  EXCELLENT: 'excellent',
  GOOD: 'good',
  FAIR: 'fair',
  POOR: 'poor'
};

// Equipment criticality
const CRITICALITY = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  CRITICAL: 'critical'
};

// Maintenance types
const MAINTENANCE_TYPES = {
  PREVENTIVE: 'preventive',
  CORRECTIVE: 'corrective',
  EMERGENCY: 'emergency',
  CALIBRATION: 'calibration',
  INSPECTION: 'inspection'
};

// Maintenance status
const MAINTENANCE_STATUS = {
  PENDING: 'pending',
  IN_PROGRESS: 'in-progress',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled'
};

// Maintenance priority
const PRIORITY = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  CRITICAL: 'critical'
};

// Maintenance result
const MAINTENANCE_RESULT = {
  SUCCESSFUL: 'successful',
  PARTIAL: 'partial',
  UNSUCCESSFUL: 'unsuccessful',
  DEFERRED: 'deferred'
};

// Chat message types
const MESSAGE_TYPES = {
  TEXT: 'text',
  IMAGE: 'image',
  FILE: 'file',
  SYSTEM: 'system'
};

// Chat room types
const ROOM_TYPES = {
  DIRECT: 'direct',
  GROUP: 'group'
};

// Notification types
const NOTIFICATION_TYPES = {
  MAINTENANCE_DUE: 'maintenance_due',
  MAINTENANCE_OVERDUE: 'maintenance_overdue',
  EQUIPMENT_STATUS_CHANGE: 'equipment_status_change',
  WORK_ORDER_ASSIGNED: 'work_order_assigned',
  WORK_ORDER_COMPLETED: 'work_order_completed',
  CHAT_MESSAGE: 'chat_message',
  MENTION: 'mention',
  SYSTEM_ALERT: 'system_alert'
};

// Notification priority
const NOTIFICATION_PRIORITY = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  URGENT: 'urgent'
};

// Departments at Zomba Central Hospital
const DEPARTMENTS = [
  'Radiology',
  'Maternity',
  'ICU',
  'Emergency',
  'Cardiology',
  'Pediatrics',
  'Laboratory',
  'Theatre',
  'Outpatient',
  'Pharmacy',
  'Dental',
  'Opthalmology',
  'Orthopedics',
  'Oncology',
  'NICU'
];

// Maintenance intervals
const MAINTENANCE_INTERVALS = {
  DAILY: 'daily',
  WEEKLY: 'weekly',
  MONTHLY: 'monthly',
  QUARTERLY: 'quarterly',
  YEARLY: 'yearly'
};

// Interval in days
const INTERVAL_DAYS = {
  [MAINTENANCE_INTERVALS.DAILY]: 1,
  [MAINTENANCE_INTERVALS.WEEKLY]: 7,
  [MAINTENANCE_INTERVALS.MONTHLY]: 30,
  [MAINTENANCE_INTERVALS.QUARTERLY]: 90,
  [MAINTENANCE_INTERVALS.YEARLY]: 365
};

// File upload limits
const UPLOAD_LIMITS = {
  MAX_FILE_SIZE: 10 * 1024 * 1024, // 10MB
  MAX_FILES_PER_UPLOAD: 10,
  ALLOWED_MIME_TYPES: [
    'image/jpeg',
    'image/png',
    'image/gif',
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'text/plain'
  ]
};

// Pagination defaults
const PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 100
};

// Cache keys
const CACHE_KEYS = {
  EQUIPMENT_STATS: 'equipment:stats',
  MAINTENANCE_STATS: 'maintenance:stats',
  USER_SESSIONS: 'user:sessions:',
  EQUIPMENT: 'equipment:',
  MAINTENANCE_LOG: 'maintenance:log:'
};

// Queue names
const QUEUES = {
  EMAIL: 'email',
  NOTIFICATION: 'notification',
  REPORT: 'report',
  BACKUP: 'backup'
};

// Report types
const REPORT_TYPES = {
  MAINTENANCE: 'maintenance',
  EQUIPMENT: 'equipment',
  INVENTORY: 'inventory',
  COST: 'cost',
  PERFORMANCE: 'performance'
};

// Export formats
const EXPORT_FORMATS = {
  PDF: 'pdf',
  EXCEL: 'excel',
  CSV: 'csv',
  JSON: 'json'
};

// Audit actions
const AUDIT_ACTIONS = {
  CREATE: 'CREATE',
  UPDATE: 'UPDATE',
  DELETE: 'DELETE',
  VIEW: 'VIEW',
  EXPORT: 'EXPORT',
  LOGIN: 'LOGIN',
  LOGOUT: 'LOGOUT',
  PASSWORD_CHANGE: 'PASSWORD_CHANGE'
};

// API endpoints
const API_ENDPOINTS = {
  AUTH: '/api/auth',
  EQUIPMENT: '/api/equipment',
  MAINTENANCE: '/api/maintenance',
  CHAT: '/api/chat',
  USERS: '/api/users',
  REPORTS: '/api/reports',
  NOTIFICATIONS: '/api/notifications'
};

// HTTP status codes
const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  ACCEPTED: 202,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE: 422,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER: 500,
  SERVICE_UNAVAILABLE: 503
};

// Error messages
const ERROR_MESSAGES = {
  UNAUTHORIZED: 'You are not authorized to perform this action',
  INVALID_CREDENTIALS: 'Invalid username or password',
  ACCOUNT_DISABLED: 'Your account has been disabled. Please contact administrator',
  TOKEN_EXPIRED: 'Your session has expired. Please log in again',
  FORBIDDEN: 'You do not have permission to access this resource',
  NOT_FOUND: 'Resource not found',
  VALIDATION_ERROR: 'Validation failed',
  DUPLICATE_ENTRY: 'Record already exists',
  INTERNAL_ERROR: 'An internal server error occurred'
};

module.exports = {
  USER_ROLES,
  EQUIPMENT_STATUS,
  EQUIPMENT_CONDITION,
  CRITICALITY,
  MAINTENANCE_TYPES,
  MAINTENANCE_STATUS,
  PRIORITY,
  MAINTENANCE_RESULT,
  MESSAGE_TYPES,
  ROOM_TYPES,
  NOTIFICATION_TYPES,
  NOTIFICATION_PRIORITY,
  DEPARTMENTS,
  MAINTENANCE_INTERVALS,
  INTERVAL_DAYS,
  UPLOAD_LIMITS,
  PAGINATION,
  CACHE_KEYS,
  QUEUES,
  REPORT_TYPES,
  EXPORT_FORMATS,
  AUDIT_ACTIONS,
  API_ENDPOINTS,
  HTTP_STATUS,
  ERROR_MESSAGES
};