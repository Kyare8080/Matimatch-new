const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs-extra');
const { v4: uuidv4 } = require('uuid');
const { executeQuery, executeTransaction } = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Ensure upload directories exist
const uploadDir = path.join(__dirname, '..', 'uploads');
const documentsDir = path.join(uploadDir, 'documents');
const selfiesDir = path.join(uploadDir, 'selfies');

async function ensureDirectories() {
  try {
    await fs.ensureDir(documentsDir);
    await fs.ensureDir(selfiesDir);
  } catch (error) {
    console.error('Error creating upload directories:', error);
    throw error;
  }
}

// Initialize directories
ensureDirectories();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = file.fieldname === 'selfie' ? selfiesDir : documentsDir;
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueId = uuidv4();
    const extension = path.extname(file.originalname).toLowerCase();
    cb(null, `${uniqueId}${extension}`);
  }
});

// File filter with validation
const fileFilter = (req, file, cb) => {
  try {
    const allowedTypes = {
      'image/jpeg': ['.jpg', '.jpeg'],
      'image/png': ['.png'],
      'image/webp': ['.webp'],
      'application/pdf': ['.pdf']
    };

    const fileExtension = path.extname(file.originalname).toLowerCase();
    const mimeType = file.mimetype;

    if (!allowedTypes[mimeType] || !allowedTypes[mimeType].includes(fileExtension)) {
      return cb(new Error(`Unsupported file type: ${mimeType}`), false);
    }

    // Security checks
    if (file.originalname.includes('..') || file.originalname.includes('/') || file.originalname.includes('\\')) {
      return cb(new Error('Invalid filename: path traversal detected'), false);
    }

    cb(null, true);
  } catch (error) {
    cb(new Error(`File validation error: ${error.message}`), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
    files: 2 // Max 2 files (document + selfie)
  }
});

// POST /api/documents/upload - Upload documents (simplified without OCR for now)
router.post('/upload', authenticateToken, upload.fields([
  { name: 'file', maxCount: 1 },
  { name: 'selfie', maxCount: 1 }
]), async (req, res) => {
  const uploadSession = uuidv4();
  console.log(`Starting document upload session: ${uploadSession}`);
  
  try {
    const { document_type, user_id } = req.body;
    const files = req.files;
    
    // Validation
    if (!document_type) {
      return res.status(400).json({ 
        message: 'Document type is required',
        code: 'MISSING_DOCUMENT_TYPE'
      });
    }

    if (!files || !files.file || !files.file[0]) {
      return res.status(400).json({ 
        message: 'Document file is required',
        code: 'MISSING_DOCUMENT_FILE'
      });
    }

    const documentFile = files.file[0];
    const selfieFile = files.selfie ? files.selfie[0] : null;
    
    console.log(`Processing ${document_type} for user ${req.user.userId}`);
    console.log(`Document: ${documentFile.filename}, Selfie: ${selfieFile ? selfieFile.filename : 'None'}`);

    // Save to database (without OCR processing for now)
    const queries = [];

    if (document_type === 'national_id' || document_type === 'drivers_license' || document_type === 'passport') {
      // Save to id_verification table
      queries.push({
        query: `
          INSERT INTO id_verification (
            user_id, id_type, id_number, id_image_path, selfie_image_path,
            verification_status, created_at
          ) VALUES (?, ?, ?, ?, ?, 'pending', NOW())
        `,
        params: [
          req.user.userId,
          document_type,
          'Pending OCR extraction',
          `/uploads/documents/${documentFile.filename}`,
          selfieFile ? `/uploads/selfies/${selfieFile.filename}` : null
        ]
      });
    } else {
      // Save to document_uploads table
      queries.push({
        query: `
          INSERT INTO document_uploads (
            user_id, document_type, file_name, file_path, verification_status
          ) VALUES (?, ?, ?, ?, 'pending')
        `,
        params: [
          req.user.userId,
          document_type,
          documentFile.originalname,
          `/uploads/documents/${documentFile.filename}`
        ]
      });
    }

    await executeTransaction(queries);

    // Prepare response
    const response = {
      success: true,
      message: 'Document uploaded successfully. OCR processing will be available soon.',
      sessionId: uploadSession,
      data: {
        documentType: document_type,
        fileName: documentFile.originalname,
        verificationStatus: 'pending',
        note: 'OCR and face matching features will be enabled after dependency installation'
      }
    };

    console.log(`Upload session ${uploadSession} completed successfully`);
    res.json(response);

  } catch (error) {
    console.error(`Upload session ${uploadSession} failed:`, error);
    
    // Clean up uploaded files on error
    try {
      if (req.files) {
        for (const fieldFiles of Object.values(req.files)) {
          for (const file of fieldFiles) {
            await fs.remove(file.path);
          }
        }
      }
    } catch (cleanupError) {
      console.error('File cleanup error:', cleanupError);
    }

    res.status(500).json({
      success: false,
      message: 'Document upload failed',
      sessionId: uploadSession,
      error: error.message,
      code: error.code || 'UPLOAD_ERROR'
    });
  }
});

// GET /api/documents/:userId - Get user's uploaded documents
router.get('/:userId', authenticateToken, async (req, res) => {
  try {
    const { userId } = req.params;
    
    // Check if user can access these documents
    if (req.user.userId !== parseInt(userId) && req.user.userType !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Get ID verification records
    const idQuery = `
      SELECT * FROM id_verification 
      WHERE user_id = ? 
      ORDER BY created_at DESC
    `;
    const idRecords = await executeQuery(idQuery, [userId]);

    // Get document uploads
    const docQuery = `
      SELECT * FROM document_uploads 
      WHERE user_id = ? 
      ORDER BY upload_date DESC
    `;
    const docRecords = await executeQuery(docQuery, [userId]);

    res.json({
      success: true,
      data: {
        idVerifications: idRecords,
        documentUploads: docRecords
      }
    });

  } catch (error) {
    console.error('Document retrieval error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve documents',
      error: error.message
    });
  }
});

// Error handling middleware for multer
router.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: 'File too large. Maximum size is 10MB.',
        code: 'FILE_TOO_LARGE'
      });
    }
    if (error.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({
        success: false,
        message: 'Too many files. Maximum is 2 files.',
        code: 'TOO_MANY_FILES'
      });
    }
  }
  
  res.status(400).json({
    success: false,
    message: error.message || 'Upload error occurred',
    code: error.code || 'UPLOAD_ERROR'
  });
});

module.exports = router;