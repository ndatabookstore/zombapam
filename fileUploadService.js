const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;
const { v4: uuidv4 } = require('uuid');
const AWS = require('aws-sdk');
const logger = require('../utils/logger');

// Configure AWS S3
const s3 = new AWS.S3({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_REGION
});

// Configure multer for local storage
const localStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../../uploads');
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${uuidv4()}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  }
});

// File filter
const fileFilter = (req, file, cb) => {
  const allowedTypes = [
    'image/jpeg',
    'image/png',
    'image/gif',
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'text/plain'
  ];
  
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only images, PDFs, and documents are allowed.'), false);
  }
};

// Multer upload instance
const upload = multer({
  storage: process.env.NODE_ENV === 'production' ? multer.memoryStorage() : localStorage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB max
    files: 10 // Max 10 files per upload
  }
});

// Upload file to S3
const uploadToS3 = async (file, folder) => {
  try {
    const key = `${folder}/${uuidv4()}${path.extname(file.originalname)}`;
    
    const params = {
      Bucket: process.env.AWS_BUCKET_NAME,
      Key: key,
      Body: file.buffer,
      ContentType: file.mimetype,
      ACL: 'private'
    };
    
    const result = await s3.upload(params).promise();
    
    return {
      url: result.Location,
      key: result.Key,
      bucket: result.Bucket,
      filename: file.originalname,
      mimetype: file.mimetype,
      size: file.size
    };
  } catch (error) {
    logger.error('S3 upload error:', error);
    throw new Error('Failed to upload file to S3');
  }
};

// Upload file to local storage
const uploadToLocal = async (file, folder) => {
  try {
    const uploadDir = path.join(__dirname, '../../uploads', folder);
    
    // Ensure directory exists
    await fs.mkdir(uploadDir, { recursive: true });
    
    const filename = `${uuidv4()}${path.extname(file.originalname)}`;
    const filepath = path.join(uploadDir, filename);
    
    // Write file
    await fs.writeFile(filepath, file.buffer);
    
    return {
      url: `/uploads/${folder}/${filename}`,
      key: `${folder}/${filename}`,
      filename: file.originalname,
      mimetype: file.mimetype,
      size: file.size
    };
  } catch (error) {
    logger.error('Local upload error:', error);
    throw new Error('Failed to upload file locally');
  }
};

// Main upload function
const uploadFile = async (file, folder = 'general') => {
  if (process.env.NODE_ENV === 'production') {
    return await uploadToS3(file, folder);
  } else {
    return await uploadToLocal(file, folder);
  }
};

// Delete file from S3
const deleteFromS3 = async (key) => {
  try {
    const params = {
      Bucket: process.env.AWS_BUCKET_NAME,
      Key: key
    };
    
    await s3.deleteObject(params).promise();
  } catch (error) {
    logger.error('S3 delete error:', error);
    throw new Error('Failed to delete file from S3');
  }
};

// Delete file from local storage
const deleteFromLocal = async (key) => {
  try {
    const filepath = path.join(__dirname, '../../uploads', key);
    await fs.unlink(filepath);
  } catch (error) {
    // Ignore if file doesn't exist
    if (error.code !== 'ENOENT') {
      logger.error('Local delete error:', error);
      throw new Error('Failed to delete file locally');
    }
  }
};

// Delete file
const deleteFile = async (key) => {
  if (process.env.NODE_ENV === 'production') {
    return await deleteFromS3(key);
  } else {
    return await deleteFromLocal(key);
  }
};

// Get file URL
const getFileUrl = (key) => {
  if (process.env.NODE_ENV === 'production') {
    return `https://${process.env.AWS_BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${key}`;
  } else {
    return `/uploads/${key}`;
  }
};

// Multer middleware for multiple file uploads
const uploadFields = upload.fields([
  { name: 'photos', maxCount: 10 },
  { name: 'manuals', maxCount: 5 },
  { name: 'attachments', maxCount: 10 },
  { name: 'beforePhotos', maxCount: 5 },
  { name: 'afterPhotos', maxCount: 5 }
]);

// Multer middleware for single file upload
const uploadSingle = upload.single('file');

// Multer middleware for array upload
const uploadArray = upload.array('files', 10);

module.exports = {
  upload,
  uploadFile,
  deleteFile,
  getFileUrl,
  uploadFields,
  uploadSingle,
  uploadArray
};