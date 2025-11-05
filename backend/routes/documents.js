const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs-extra');
const { v4: uuidv4 } = require('uuid');
const Tesseract = require('tesseract.js');
const Jimp = require('jimp');
const sharp = require('sharp');
const { executeQuery, executeTransaction } = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Ensure upload directories exist
const uploadDir = path.join(__dirname, '..', 'uploads');
const documentsDir = path.join(uploadDir, 'documents');
const selfiesDir = path.join(uploadDir, 'selfies');
const processedDir = path.join(uploadDir, 'processed');

async function ensureDirectories() {
  try {
    await fs.ensureDir(documentsDir);
    await fs.ensureDir(selfiesDir);
    await fs.ensureDir(processedDir);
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

// File filter with comprehensive validation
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

    // Check if mime type is allowed
    if (!allowedTypes[mimeType]) {
      return cb(new Error(`Unsupported file type: ${mimeType}. Allowed types: ${Object.keys(allowedTypes).join(', ')}`), false);
    }

    // Check if extension matches mime type
    if (!allowedTypes[mimeType].includes(fileExtension)) {
      return cb(new Error(`File extension ${fileExtension} does not match mime type ${mimeType}`), false);
    }

    // Additional security checks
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

// OCR Processing with comprehensive error handling
class OCRProcessor {
  constructor() {
    this.maxRetries = 3;
    this.retryDelay = 1000;
  }

  async processWithRetry(imagePath, options = {}) {
    let lastError;
    
    for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
      try {
        console.log(`OCR attempt ${attempt}/${this.maxRetries} for: ${path.basename(imagePath)}`);
        
        const result = await this.performOCR(imagePath, options);
        
        if (result.confidence < 30) {
          throw new Error(`Low OCR confidence: ${result.confidence}%. Text may be unreliable.`);
        }
        
        return result;
      } catch (error) {
        lastError = error;
        console.error(`OCR attempt ${attempt} failed:`, error.message);
        
        if (attempt < this.maxRetries) {
          await this.delay(this.retryDelay * attempt);
        }
      }
    }
    
    throw new Error(`OCR processing failed after ${this.maxRetries} attempts: ${lastError.message}`);
  }

  async performOCR(imagePath, options = {}) {
    try {
      // Preprocess image for better OCR results
      const processedImagePath = await this.preprocessImage(imagePath);
      
      const { data } = await Tesseract.recognize(processedImagePath, 'eng', {
        logger: m => {
          if (m.status === 'recognizing text') {
            console.log(`OCR Progress: ${Math.round(m.progress * 100)}%`);
          }
        },
        tessedit_char_whitelist: options.whitelist || 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 .-/',
        tessedit_pageseg_mode: options.pageSegMode || Tesseract.PSM.AUTO,
        ...options.tessOptions
      });

      // Clean up processed image
      if (processedImagePath !== imagePath) {
        await fs.remove(processedImagePath);
      }

      return {
        text: data.text.trim(),
        confidence: data.confidence,
        words: data.words.map(word => ({
          text: word.text,
          confidence: word.confidence,
          bbox: word.bbox
        }))
      };
    } catch (error) {
      throw new Error(`OCR processing error: ${error.message}`);
    }
  }

  async preprocessImage(imagePath) {
    try {
      const processedPath = path.join(processedDir, `processed_${path.basename(imagePath)}`);
      
      // Enhanced image preprocessing for better OCR
      await sharp(imagePath)
        .resize(null, 1000, { 
          withoutEnlargement: true,
          fastShrinkOnLoad: false 
        })
        .normalize()
        .sharpen({ sigma: 1, flat: 1, jagged: 2 })
        .modulate({
          brightness: 1.1,
          contrast: 1.2
        })
        .png({ quality: 90 })
        .toFile(processedPath);

      return processedPath;
    } catch (error) {
      console.warn(`Image preprocessing failed, using original: ${error.message}`);
      return imagePath;
    }
  }

  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Validate extracted text based on document type
  validateDocumentText(text, documentType, expectedData = {}) {
    const validation = {
      isValid: true,
      errors: [],
      warnings: [],
      extractedData: {}
    };

    try {
      const cleanText = text.toUpperCase().replace(/\s+/g, ' ').trim();
      
      switch (documentType) {
        case 'national_id':
          validation.extractedData = this.validateNationalID(cleanText, expectedData);
          break;
        case 'drivers_license':
          validation.extractedData = this.validateDriversLicense(cleanText, expectedData);
          break;
        case 'passport':
          validation.extractedData = this.validatePassport(cleanText, expectedData);
          break;
        default:
          validation.extractedData = { text: cleanText };
          validation.warnings.push('Document type validation not implemented');
      }

      // General validation checks
      if (cleanText.length < 10) {
        validation.errors.push('Extracted text too short - document may be unreadable');
        validation.isValid = false;
      }

      if (!/[0-9]/.test(cleanText)) {
        validation.warnings.push('No numbers detected - this may indicate OCR issues');
      }

    } catch (error) {
      validation.errors.push(`Validation error: ${error.message}`);
      validation.isValid = false;
    }

    return validation;
  }

  validateNationalID(text, expectedData) {
    const data = { type: 'national_id' };
    
    // Extract ID number pattern
    const idNumberMatch = text.match(/(\d{4}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{4})/);
    if (idNumberMatch) {
      data.idNumber = idNumberMatch[1].replace(/[-\s]/g, '');
    }

    // Extract name patterns
    const nameMatch = text.match(/([A-Z\s,]+)(?=\s*\d{4}|\s*REPUBLIC)/);
    if (nameMatch) {
      data.fullName = nameMatch[1].trim();
    }

    return data;
  }

  validateDriversLicense(text, expectedData) {
    const data = { type: 'drivers_license' };
    
    // Extract license number
    const licenseMatch = text.match(/([A-Z]\d{2}[-\s]?\d{2}[-\s]?\d{6})/);
    if (licenseMatch) {
      data.licenseNumber = licenseMatch[1].replace(/[-\s]/g, '');
    }

    return data;
  }

  validatePassport(text, expectedData) {
    const data = { type: 'passport' };
    
    // Extract passport number
    const passportMatch = text.match(/([A-Z]{1,2}\d{6,7})/);
    if (passportMatch) {
      data.passportNumber = passportMatch[1];
    }

    return data;
  }
}

// Face matching placeholder (would need face-api.js setup)
class FaceMatchingService {
  async compareFaces(documentImagePath, selfieImagePath) {
    try {
      // Placeholder for face matching implementation
      // In a real implementation, you would:
      // 1. Load face detection models
      // 2. Detect faces in both images
      // 3. Extract face descriptors
      // 4. Compare descriptors and return similarity score
      
      console.log('Face matching service called (placeholder implementation)');
      
      // Return mock score for now
      return {
        score: 0.85,
        isMatch: true,
        confidence: 'high',
        message: 'Face matching completed successfully (mock implementation)'
      };
    } catch (error) {
      throw new Error(`Face matching error: ${error.message}`);
    }
  }
}

const ocrProcessor = new OCRProcessor();
const faceMatchingService = new FaceMatchingService();

// POST /api/documents/upload - Upload and process documents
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

    // Process document with OCR
    let ocrResult = null;
    let faceMatchResult = null;
    const processingErrors = [];
    const processingWarnings = [];

    try {
      console.log('Starting OCR processing...');
      ocrResult = await ocrProcessor.processWithRetry(documentFile.path, {
        pageSegMode: Tesseract.PSM.AUTO,
        tessOptions: {
          tessedit_do_invert: 0,
        }
      });
      
      console.log(`OCR completed with ${ocrResult.confidence}% confidence`);
      
      // Validate extracted text
      const validation = ocrProcessor.validateDocumentText(
        ocrResult.text, 
        document_type, 
        { expectedUserId: req.user.userId }
      );
      
      if (!validation.isValid) {
        processingErrors.push(...validation.errors);
      }
      processingWarnings.push(...validation.warnings);
      
      ocrResult.validation = validation;
      
    } catch (ocrError) {
      processingErrors.push(`OCR processing failed: ${ocrError.message}`);
      console.error('OCR Error:', ocrError);
    }

    // Process face matching if selfie provided
    if (selfieFile) {
      try {
        console.log('Starting face matching...');
        faceMatchResult = await faceMatchingService.compareFaces(
          documentFile.path,
          selfieFile.path
        );
        console.log(`Face matching completed with score: ${faceMatchResult.score}`);
      } catch (faceError) {
        processingErrors.push(`Face matching failed: ${faceError.message}`);
        console.error('Face Matching Error:', faceError);
      }
    }

    // Save to database
    const verificationStatus = processingErrors.length === 0 ? 'pending' : 'rejected';
    const queries = [];

    if (document_type === 'national_id' || document_type === 'drivers_license' || document_type === 'passport') {
      // Save to id_verification table
      queries.push({
        query: `
          INSERT INTO id_verification (
            user_id, id_type, id_number, id_image_path, selfie_image_path,
            ocr_extracted_text, face_match_score, verification_status,
            created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())
        `,
        params: [
          req.user.userId,
          document_type,
          ocrResult?.validation?.extractedData?.idNumber || 'Not extracted',
          `/uploads/documents/${documentFile.filename}`,
          selfieFile ? `/uploads/selfies/${selfieFile.filename}` : null,
          ocrResult ? ocrResult.text : null,
          faceMatchResult ? faceMatchResult.score : null,
          verificationStatus
        ]
      });
    } else {
      // Save to document_uploads table
      queries.push({
        query: `
          INSERT INTO document_uploads (
            user_id, document_type, file_name, file_path, verification_status
          ) VALUES (?, ?, ?, ?, ?)
        `,
        params: [
          req.user.userId,
          document_type,
          documentFile.originalname,
          `/uploads/documents/${documentFile.filename}`,
          verificationStatus
        ]
      });
    }

    await executeTransaction(queries);

    // Prepare response
    const response = {
      success: true,
      message: 'Document uploaded and processed successfully',
      sessionId: uploadSession,
      data: {
        documentType: document_type,
        fileName: documentFile.originalname,
        verificationStatus,
        ocr: ocrResult ? {
          confidence: ocrResult.confidence,
          textLength: ocrResult.text.length,
          validation: ocrResult.validation
        } : null,
        faceMatch: faceMatchResult ? {
          score: faceMatchResult.score,
          isMatch: faceMatchResult.isMatch,
          confidence: faceMatchResult.confidence
        } : null
      }
    };

    if (processingErrors.length > 0) {
      response.errors = processingErrors;
      response.message = 'Document uploaded but processing encountered errors';
    }

    if (processingWarnings.length > 0) {
      response.warnings = processingWarnings;
    }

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