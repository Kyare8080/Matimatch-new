const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;
const { executeQuery, executeTransaction } = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    const uploadPath = file.fieldname === 'id_image' 
      ? path.join(__dirname, '../uploads/ids')
      : path.join(__dirname, '../uploads/selfies');
    
    try {
      await fs.mkdir(uploadPath, { recursive: true });
      cb(null, uploadPath);
    } catch (error) {
      cb(error);
    }
  },
  filename: (req, file, cb) => {
    const userId = req.body.user_id || 'unknown';
    const timestamp = Date.now();
    const ext = path.extname(file.originalname);
    const prefix = file.fieldname === 'id_image' ? 'id' : 'selfie';
    cb(null, `${prefix}_${userId}_${timestamp}${ext}`);
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only JPEG, JPG and PNG images are allowed'));
    }
  }
});

// Submit verification request
router.post('/submit', authenticateToken, upload.fields([
  { name: 'id_image', maxCount: 1 },
  { name: 'selfie_image', maxCount: 1 }
]), async (req, res) => {
  try {
    const { user_id, id_type, user_type } = req.body;
    
    // Verify that the user_id matches the authenticated user
    if (parseInt(user_id) !== req.user.user_id) {
      return res.status(403).json({ message: 'Unauthorized access' });
    }

    // Check if files were uploaded
    if (!req.files || !req.files.id_image || !req.files.selfie_image) {
      return res.status(400).json({ message: 'Both ID image and selfie are required' });
    }

    const idImagePath = `/uploads/ids/${req.files.id_image[0].filename}`;
    const selfieImagePath = `/uploads/selfies/${req.files.selfie_image[0].filename}`;

    // Check if user already has a pending/verified verification
    const existingVerification = await executeQuery(
      'SELECT * FROM id_verification WHERE user_id = ? AND verification_status IN ("pending", "verified")',
      [user_id]
    );

    if (existingVerification.length > 0) {
      return res.status(400).json({ 
        message: 'You already have a verification request in progress or completed' 
      });
    }

    // Extract ID number from OCR (mock implementation)
    const mockOcrText = `${id_type.replace('_', ' ').toUpperCase()}\nUser: ${req.user.email}\nID: ${generateMockIdNumber()}`;
    const mockIdNumber = generateMockIdNumber();

    // Mock face matching score (in real implementation, use OpenCV/face recognition)
    const faceMatchScore = Math.random() * 0.4 + 0.6; // Random score between 0.6-1.0

    // Insert verification record
    const insertResult = await executeQuery(
      `INSERT INTO id_verification (
        user_id, id_type, id_number, id_image_path, selfie_image_path,
        ocr_extracted_text, face_match_score, verification_status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', NOW())`,
      [
        user_id, id_type, mockIdNumber, idImagePath, selfieImagePath,
        mockOcrText, faceMatchScore
      ]
    );

    // Auto-approve or flag for manual review based on face match score
    let finalStatus = 'pending';
    if (faceMatchScore >= 0.85) {
      finalStatus = 'verified';
      // Update verification status
      await executeQuery(
        'UPDATE id_verification SET verification_status = ?, verification_date = NOW() WHERE verification_id = ?',
        ['verified', insertResult.insertId]
      );
      
      // Update user verification status
      await executeQuery(
        'UPDATE users SET verification_status = "verified" WHERE user_id = ?',
        [user_id]
      );
    } else if (faceMatchScore < 0.7) {
      finalStatus = 'rejected';
      // Update verification status
      await executeQuery(
        'UPDATE id_verification SET verification_status = ?, verification_date = NOW() WHERE verification_id = ?',
        ['rejected', insertResult.insertId]
      );
    }

    res.json({
      message: 'Verification submitted successfully',
      verification_id: insertResult.insertId,
      status: finalStatus,
      face_match_score: faceMatchScore
    });

  } catch (error) {
    console.error('Verification submission error:', error);
    res.status(500).json({ message: 'Failed to submit verification' });
  }
});

// Get user's verification status
router.get('/status/:user_id', authenticateToken, async (req, res) => {
  try {
    const userId = parseInt(req.params.user_id);
    
    // Verify access
    if (userId !== req.user.user_id && req.user.user_type !== 'admin') {
      return res.status(403).json({ message: 'Unauthorized access' });
    }

    const verification = await executeQuery(
      `SELECT verification_id, id_type, verification_status, face_match_score,
       created_at, verification_date, verified_by
       FROM id_verification 
       WHERE user_id = ? 
       ORDER BY created_at DESC 
       LIMIT 1`,
      [userId]
    );

    if (verification.length === 0) {
      return res.json({ 
        verification_status: 'not_submitted',
        message: 'No verification request found'
      });
    }

    res.json({
      verification: verification[0]
    });

  } catch (error) {
    console.error('Error fetching verification status:', error);
    res.status(500).json({ message: 'Failed to fetch verification status' });
  }
});

// Admin routes
router.get('/admin/verifications', authenticateToken, async (req, res) => {
  try {
    // Check if user is admin
    if (req.user.user_type !== 'admin') {
      return res.status(403).json({ message: 'Admin access required' });
    }

    const { status, user_type, page = 1, limit = 50 } = req.query;
    const offset = (page - 1) * limit;

    let whereConditions = [];
    let queryParams = [];

    if (status && status !== 'all') {
      whereConditions.push('iv.verification_status = ?');
      queryParams.push(status);
    }

    if (user_type && user_type !== 'all') {
      whereConditions.push('u.user_type = ?');
      queryParams.push(user_type);
    }

    const whereClause = whereConditions.length > 0 
      ? `WHERE ${whereConditions.join(' AND ')}`
      : '';

    queryParams.push(parseInt(limit), parseInt(offset));

    const verifications = await executeQuery(
      `SELECT 
        iv.verification_id, iv.user_id, iv.id_type, iv.id_number,
        iv.id_image_path, iv.selfie_image_path, iv.ocr_extracted_text,
        iv.face_match_score, iv.verification_status, iv.created_at,
        iv.verification_date, iv.verified_by,
        u.email, u.user_type,
        CONCAT(up.first_name, ' ', COALESCE(up.middle_name, ''), ' ', up.last_name) as full_name
      FROM id_verification iv
      JOIN users u ON iv.user_id = u.user_id
      LEFT JOIN user_profiles up ON u.user_id = up.user_id
      ${whereClause}
      ORDER BY iv.created_at DESC
      LIMIT ? OFFSET ?`,
      queryParams
    );

    // Get total count for pagination
    const countResult = await executeQuery(
      `SELECT COUNT(*) as total
       FROM id_verification iv
       JOIN users u ON iv.user_id = u.user_id
       ${whereClause}`,
      queryParams.slice(0, -2) // Remove limit and offset params
    );

    res.json({
      verifications,
      pagination: {
        total: countResult[0].total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(countResult[0].total / limit)
      }
    });

  } catch (error) {
    console.error('Error fetching verifications for admin:', error);
    res.status(500).json({ message: 'Failed to fetch verifications' });
  }
});

// Admin: Update verification status
router.put('/admin/verifications/:verification_id', authenticateToken, async (req, res) => {
  try {
    // Check if user is admin
    if (req.user.user_type !== 'admin') {
      return res.status(403).json({ message: 'Admin access required' });
    }

    const { verification_id } = req.params;
    const { action, reason } = req.body;

    if (!['verified', 'rejected'].includes(action)) {
      return res.status(400).json({ message: 'Invalid action. Must be "verified" or "rejected"' });
    }

    // Get the verification record
    const verification = await executeQuery(
      'SELECT user_id FROM id_verification WHERE verification_id = ?',
      [verification_id]
    );

    if (verification.length === 0) {
      return res.status(404).json({ message: 'Verification record not found' });
    }

    const userId = verification[0].user_id;

    // Update verification status
    const updateQuery = action === 'rejected' && reason
      ? 'UPDATE id_verification SET verification_status = ?, verification_date = NOW(), verified_by = ?, rejection_reason = ? WHERE verification_id = ?'
      : 'UPDATE id_verification SET verification_status = ?, verification_date = NOW(), verified_by = ? WHERE verification_id = ?';

    const updateParams = action === 'rejected' && reason
      ? [action, req.user.user_id, reason, verification_id]
      : [action, req.user.user_id, verification_id];

    await executeQuery(updateQuery, updateParams);

    // Update user verification status
    if (action === 'verified') {
      await executeQuery(
        'UPDATE users SET verification_status = "verified" WHERE user_id = ?',
        [userId]
      );
    } else if (action === 'rejected') {
      await executeQuery(
        'UPDATE users SET verification_status = "pending" WHERE user_id = ?',
        [userId]
      );
    }

    res.json({
      message: `Verification ${action} successfully`,
      verification_id: parseInt(verification_id),
      status: action
    });

  } catch (error) {
    console.error('Error updating verification status:', error);
    res.status(500).json({ message: 'Failed to update verification status' });
  }
});

// Admin: Get verification details
router.get('/admin/verifications/:verification_id', authenticateToken, async (req, res) => {
  try {
    // Check if user is admin
    if (req.user.user_type !== 'admin') {
      return res.status(403).json({ message: 'Admin access required' });
    }

    const { verification_id } = req.params;

    const verification = await executeQuery(
      `SELECT 
        iv.*, 
        u.email, u.user_type,
        CONCAT(up.first_name, ' ', COALESCE(up.middle_name, ''), ' ', up.last_name) as full_name,
        admin.email as verified_by_email
      FROM id_verification iv
      JOIN users u ON iv.user_id = u.user_id
      LEFT JOIN user_profiles up ON u.user_id = up.user_id
      LEFT JOIN users admin ON iv.verified_by = admin.user_id
      WHERE iv.verification_id = ?`,
      [verification_id]
    );

    if (verification.length === 0) {
      return res.status(404).json({ message: 'Verification record not found' });
    }

    res.json({ verification: verification[0] });

  } catch (error) {
    console.error('Error fetching verification details:', error);
    res.status(500).json({ message: 'Failed to fetch verification details' });
  }
});

// Helper function to generate mock ID numbers
function generateMockIdNumber() {
  return Math.random().toString(36).substring(2, 15).toUpperCase();
}

// Serve uploaded files
router.get('/uploads/:type/:filename', (req, res) => {
  const { type, filename } = req.params;
  
  if (!['ids', 'selfies'].includes(type)) {
    return res.status(404).json({ message: 'Invalid file type' });
  }

  const filePath = path.join(__dirname, `../uploads/${type}/${filename}`);
  res.sendFile(filePath, (err) => {
    if (err) {
      res.status(404).json({ message: 'File not found' });
    }
  });
});

module.exports = router;