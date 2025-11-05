// routes/ocr.js - OCR ID Information Extraction (Mock/Simplified Version)
const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, path.join(__dirname, '../uploads/temp'));
  },
  filename: function (req, file, cb) {
    cb(null, `${Date.now()}-${file.originalname}`);
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only JPEG and PNG images are allowed'));
    }
  }
});

/**
 * POST /api/ocr/extract-id-info
 * Mock OCR endpoint - returns empty data for now
 * TODO: Implement actual OCR using Tesseract or cloud OCR service
 */
router.post('/extract-id-info', upload.single('id_image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No ID image provided'
      });
    }

    console.log('📄 OCR request received for file:', req.file.originalname);

    // Mock response - in production, this would call an OCR service
    // For now, return empty data so user can manually fill the form
    const mockResponse = {
      success: true,
      detected_id_type: 'unknown',
      extracted_data: {
        first_name: '',
        middle_name: '',
        last_name: '',
        full_name: '',
        birth_date: '',
        id_number: '',
        address: ''
      },
      raw_text: '',
      confidence: 0.5,
      message: 'ID uploaded successfully. Please manually enter your information in the next step.',
      note: 'OCR processing is currently simplified. Full OCR integration coming soon.'
    };

    // Clean up uploaded file
    const fs = require('fs');
    if (fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }

    res.json(mockResponse);

  } catch (error) {
    console.error('OCR error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to process ID image',
      error: error.message
    });
  }
});

module.exports = router;
