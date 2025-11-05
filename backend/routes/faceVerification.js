// routes/faceVerification.js - Face Verification Integration with Python Service
const express = require('express');
const router = express.Router();
const multer = require('multer');
const axios = require('axios');
const fs = require('fs');
const path = require('path');
const { executeQuery } = require('../config/database');

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadPath = path.join(__dirname, '../uploads/id-verification');
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: function (req, file, cb) {
    const uniqueName = `${Date.now()}-${Math.random().toString(36).substring(7)}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  },
  fileFilter: function (req, file, cb) {
    const allowedMimes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only JPEG, PNG, and WebP images are allowed'));
    }
  }
});

// Python Face Recognition Service URL
const FACE_SERVICE_URL = process.env.FACE_SERVICE_URL || 'http://localhost:5001';

/**
 * Convert image file to base64
 */
function imageToBase64(filePath) {
  const imageBuffer = fs.readFileSync(filePath);
  return imageBuffer.toString('base64');
}

/**
 * POST /api/face-verification/verify
 * Verify face match between ID and selfie
 */
router.post('/verify', upload.fields([
  { name: 'id_image', maxCount: 1 },
  { name: 'selfie_image', maxCount: 1 }
]), async (req, res) => {
  let idImagePath = null;
  let selfieImagePath = null;

  try {
    // Validate uploaded files
    if (!req.files || !req.files.id_image || !req.files.selfie_image) {
      return res.status(400).json({
        success: false,
        error: 'Both ID image and selfie image are required'
      });
    }

    idImagePath = req.files.id_image[0].path;
    selfieImagePath = req.files.selfie_image[0].path;

    const userId = req.body.user_id || 'anonymous';

    console.log('📸 Face verification request:', {
      userId,
      idImage: req.files.id_image[0].originalname,
      selfieImage: req.files.selfie_image[0].originalname
    });

    // Convert images to base64
    const idImageBase64 = imageToBase64(idImagePath);
    const selfieImageBase64 = imageToBase64(selfieImagePath);

    // Call Python face recognition service
    const verificationResponse = await axios.post(`${FACE_SERVICE_URL}/verify-face`, {
      id_image: idImageBase64,
      selfie_image: selfieImageBase64,
      user_id: userId
    }, {
      timeout: 30000 // 30 second timeout
    });

    const verificationResult = verificationResponse.data;

    // Log verification attempt
    try {
      await executeQuery(
        `INSERT INTO id_verification_logs
        (user_id, verification_type, match_result, confidence_score, distance, verified_at)
        VALUES (?, ?, ?, ?, ?, NOW())`,
        [
          userId,
          'face_match',
          verificationResult.verification.match ? 1 : 0,
          verificationResult.verification.confidence,
          verificationResult.verification.distance
        ]
      );
    } catch (logError) {
      console.error('Failed to log verification:', logError);
      // Continue even if logging fails
    }

    // Clean up uploaded files
    try {
      fs.unlinkSync(idImagePath);
      fs.unlinkSync(selfieImagePath);
    } catch (cleanupError) {
      console.error('Failed to clean up files:', cleanupError);
    }

    // Return verification result
    res.json({
      success: true,
      verification: verificationResult.verification,
      message: verificationResult.message
    });

  } catch (error) {
    // Clean up files on error
    try {
      if (idImagePath && fs.existsSync(idImagePath)) fs.unlinkSync(idImagePath);
      if (selfieImagePath && fs.existsSync(selfieImagePath)) fs.unlinkSync(selfieImagePath);
    } catch (cleanupError) {
      console.error('Failed to clean up files on error:', cleanupError);
    }

    console.error('Face verification error:', error.message);

    if (error.response) {
      // Python service returned an error
      return res.status(error.response.status).json({
        success: false,
        error: error.response.data.error || 'Face verification failed',
        details: error.response.data
      });
    } else if (error.request) {
      // Python service is not reachable
      return res.status(503).json({
        success: false,
        error: 'Face verification service is unavailable. Please try again later.'
      });
    } else {
      // Other errors
      return res.status(500).json({
        success: false,
        error: 'Internal server error during face verification'
      });
    }
  }
});

/**
 * POST /api/face-verification/verify-base64
 * Verify face match using base64 encoded images (for webcam capture)
 */
router.post('/verify-base64', async (req, res) => {
  try {
    const { id_image, selfie_image, user_id } = req.body;

    if (!id_image || !selfie_image) {
      return res.status(400).json({
        success: false,
        error: 'Both id_image and selfie_image base64 strings are required'
      });
    }

    console.log('📸 Face verification request (base64):', {
      userId: user_id || 'anonymous'
    });

    // Call Python face recognition service
    const verificationResponse = await axios.post(`${FACE_SERVICE_URL}/verify-face`, {
      id_image,
      selfie_image,
      user_id: user_id || 'anonymous'
    }, {
      timeout: 30000 // 30 second timeout
    });

    const verificationResult = verificationResponse.data;

    // Log verification attempt
    try {
      await executeQuery(
        `INSERT INTO id_verification_logs
        (user_id, verification_type, match_result, confidence_score, distance, verified_at)
        VALUES (?, ?, ?, ?, ?, NOW())`,
        [
          user_id || 'anonymous',
          'face_match',
          verificationResult.verification.match ? 1 : 0,
          verificationResult.verification.confidence,
          verificationResult.verification.distance
        ]
      );
    } catch (logError) {
      console.error('Failed to log verification:', logError);
    }

    res.json({
      success: true,
      verification: verificationResult.verification,
      message: verificationResult.message
    });

  } catch (error) {
    console.error('Face verification error (base64):', error.message);

    if (error.response) {
      return res.status(error.response.status).json({
        success: false,
        error: error.response.data.error || 'Face verification failed',
        details: error.response.data
      });
    } else if (error.request) {
      return res.status(503).json({
        success: false,
        error: 'Face verification service is unavailable. Please try again later.'
      });
    } else {
      return res.status(500).json({
        success: false,
        error: 'Internal server error during face verification'
      });
    }
  }
});

/**
 * GET /api/face-verification/health
 * Check if face verification service is running
 */
router.get('/health', async (req, res) => {
  try {
    const healthResponse = await axios.get(`${FACE_SERVICE_URL}/health`, {
      timeout: 5000
    });

    res.json({
      success: true,
      service: healthResponse.data,
      connection: 'healthy'
    });
  } catch (error) {
    res.status(503).json({
      success: false,
      error: 'Face verification service is unavailable',
      connection: 'unhealthy'
    });
  }
});

/**
 * GET /api/face-verification/metrics
 * Get verification accuracy metrics
 */
router.get('/metrics', async (req, res) => {
  try {
    const metricsResponse = await axios.get(`${FACE_SERVICE_URL}/metrics`, {
      timeout: 5000
    });

    res.json({
      success: true,
      metrics: metricsResponse.data.metrics
    });
  } catch (error) {
    console.error('Failed to fetch metrics:', error.message);
    res.status(503).json({
      success: false,
      error: 'Failed to fetch verification metrics'
    });
  }
});

module.exports = router;
