import React, { useState, useRef, useCallback } from 'react';
import './OCRIdUpload.css';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const OCRIdUpload = ({
  onExtractedData,
  onError,
  disabled = false,
  className = ''
}) => {
  const [uploadedId, setUploadedId] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [extractedData, setExtractedData] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState('');
  const [processingStep, setProcessingStep] = useState('');
  const fileInputRef = useRef(null);

  // Supported ID types for Philippines
  const supportedIdTypes = [
    { id: 'national_id', name: 'National ID (PhilID)', icon: '🆔' },
    { id: 'drivers_license', name: 'Driver\'s License', icon: '🚗' },
    { id: 'passport', name: 'Philippine Passport', icon: '📘' },
    { id: 'prc_id', name: 'PRC License', icon: '🏥' },
    { id: 'sss_id', name: 'SSS ID', icon: '💼' },
    { id: 'umid', name: 'UMID', icon: '🪪' },
    { id: 'postal_id', name: 'Postal ID', icon: '📮' }
  ];

  const validateFile = (file) => {
    const maxSize = 10 * 1024 * 1024; // 10MB
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png'];

    if (!allowedTypes.includes(file.type)) {
      return 'Please upload a valid image file (JPG, JPEG, PNG)';
    }

    if (file.size > maxSize) {
      return 'File size must be less than 10MB';
    }

    return null;
  };

  const processOCR = async (file) => {
    setIsProcessing(true);
    setError('');
    setProcessingStep('Uploading image...');

    try {
      const formData = new FormData();
      formData.append('id_image', file);
      formData.append('extract_personal_info', 'true');

      setProcessingStep('Extracting text from ID...');

      const response = await fetch(`${API_BASE_URL}/ocr/extract-id-info`, {
        method: 'POST',
        body: formData
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Failed to process ID');
      }

      setProcessingStep('Parsing extracted information...');

      // Simulate processing time for better UX
      await new Promise(resolve => setTimeout(resolve, 1000));

      const extractedInfo = {
        firstName: result.extracted_data?.first_name || '',
        middleName: result.extracted_data?.middle_name || '',
        lastName: result.extracted_data?.last_name || '',
        fullName: result.extracted_data?.full_name || '',
        dateOfBirth: result.extracted_data?.birth_date || '',
        idNumber: result.extracted_data?.id_number || '',
        idType: result.detected_id_type || 'unknown',
        address: result.extracted_data?.address || '',
        rawText: result.raw_text || '',
        confidence: result.confidence || 0
      };

      setExtractedData(extractedInfo);
      setProcessingStep('✅ Information extracted successfully!');

      // Notify parent component
      if (onExtractedData) {
        onExtractedData(extractedInfo);
      }

    } catch (err) {
      console.error('OCR processing error:', err);
      const errorMessage = err.message || 'Failed to extract information from ID. Please try again.';
      setError(errorMessage);
      if (onError) {
        onError(errorMessage);
      }
    } finally {
      setIsProcessing(false);
      setTimeout(() => setProcessingStep(''), 3000);
    }
  };

  const handleFileSelect = useCallback(async (files) => {
    if (!files || files.length === 0) return;

    const file = files[0];
    const validationError = validateFile(file);

    if (validationError) {
      setError(validationError);
      return;
    }

    setUploadedId({
      file,
      name: file.name,
      size: file.size,
      preview: URL.createObjectURL(file)
    });

    // Start OCR processing immediately
    await processOCR(file);
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (disabled) return;
    handleFileSelect(e.dataTransfer.files);
  }, [disabled, handleFileSelect]);

  const handleDrag = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const removeId = () => {
    setUploadedId(null);
    setExtractedData(null);
    setError('');
    setProcessingStep('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const retryOCR = async () => {
    if (uploadedId?.file) {
      await processOCR(uploadedId.file);
    }
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className={`ocr-id-upload ${className}`}>
      <div className="ocr-header">
        <h3>📋 ID Verification</h3>
        <p className="ocr-subtitle">
          Upload a valid government-issued ID for account verification and registration.
        </p>
      </div>


      {error && (
        <div className="ocr-error">
          <span className="error-icon">⚠️</span>
          <span>{error}</span>
          {uploadedId && (
            <button onClick={retryOCR} className="retry-btn" disabled={isProcessing}>
              🔄 Retry
            </button>
          )}
        </div>
      )}

      {!uploadedId && (
        <div
          className={`upload-zone ${dragActive ? 'drag-active' : ''} ${disabled ? 'disabled' : ''}`}
          onDrop={handleDrop}
          onDragOver={handleDrag}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onClick={() => !disabled && fileInputRef.current?.click()}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/jpg,image/png"
            onChange={(e) => handleFileSelect(e.target.files)}
            style={{ display: 'none' }}
            disabled={disabled}
          />

          <div className="upload-content">
            <div className="upload-icon">📤</div>
            <h3>Upload Your Government ID</h3>
            <p>Click to browse or drag and drop your ID image here</p>
            <div className="upload-requirements">
              <p><strong>Valid IDs:</strong> National ID (PhilID), Driver's License, Passport, PRC ID, SSS ID, UMID, Postal ID</p>
              <p><strong>Requirements:</strong> Clear, readable image • Good lighting, no shadows • Max 10MB • JPG/PNG format</p>
              <p><strong>Purpose:</strong> Account verification and identity confirmation for registration</p>
            </div>
          </div>
        </div>
      )}

      {uploadedId && (
        <div className="uploaded-id-container">
          <div className="uploaded-id">
            <div className="id-preview">
              <img src={uploadedId.preview} alt="Uploaded ID" />
              <button
                onClick={removeId}
                className="remove-id-btn"
                disabled={isProcessing}
              >
                ✕
              </button>
            </div>
            <div className="id-info">
              <h4>📄 {uploadedId.name}</h4>
              <p>Size: {formatFileSize(uploadedId.size)}</p>
              {extractedData?.idType && extractedData.idType !== 'unknown' && (
                <p>Type: {supportedIdTypes.find(t => t.id === extractedData.idType)?.name || 'Unknown ID'}</p>
              )}
            </div>
          </div>

          {/* Processing Status */}
          {isProcessing && (
            <div className="processing-status">
              <div className="processing-spinner"></div>
              <p>{processingStep}</p>
              <div className="processing-bar">
                <div className="processing-fill"></div>
              </div>
            </div>
          )}

          {/* Processing Complete Message */}
          {processingStep && !isProcessing && (
            <div className="processing-complete">
              <p>{processingStep}</p>
            </div>
          )}

          {/* Extracted Information Preview */}
          {extractedData && !isProcessing && (
            <div className="extracted-info">
              <h4>🎯 Extracted Information:</h4>
              <div className="info-grid">
                {extractedData.firstName && (
                  <div className="info-item">
                    <label>First Name:</label>
                    <span>{extractedData.firstName}</span>
                  </div>
                )}
                {extractedData.middleName && (
                  <div className="info-item">
                    <label>Middle Name:</label>
                    <span>{extractedData.middleName}</span>
                  </div>
                )}
                {extractedData.lastName && (
                  <div className="info-item">
                    <label>Last Name:</label>
                    <span>{extractedData.lastName}</span>
                  </div>
                )}
                {extractedData.dateOfBirth && (
                  <div className="info-item">
                    <label>Date of Birth:</label>
                    <span>{extractedData.dateOfBirth}</span>
                  </div>
                )}
                {extractedData.idNumber && (
                  <div className="info-item">
                    <label>ID Number:</label>
                    <span>{extractedData.idNumber}</span>
                  </div>
                )}
                {extractedData.address && (
                  <div className="info-item">
                    <label>Address:</label>
                    <span>{extractedData.address}</span>
                  </div>
                )}
              </div>

              {extractedData.confidence && (
                <div className="confidence-indicator">
                  <label>Extraction Confidence:</label>
                  <div className="confidence-bar">
                    <div
                      className="confidence-fill"
                      style={{ width: `${extractedData.confidence * 100}%` }}
                    ></div>
                  </div>
                  <span>{Math.round(extractedData.confidence * 100)}%</span>
                </div>
              )}

              <div className="extraction-note">
                <p>ℹ️ This information will be used to pre-fill your registration form. You can edit any details in the next step.</p>
              </div>
            </div>
          )}
        </div>
      )}

    </div>
  );
};

export default OCRIdUpload;