import React, { useState, useRef } from 'react';
import './DocumentUpload.css';
import CameraCapture from './CameraCapture';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const DOCUMENT_TYPES = {
  NATIONAL_ID: 'national_id',
  DRIVERS_LICENSE: 'drivers_license',
  PASSPORT: 'passport',
  BIRTH_CERTIFICATE: 'birth_certificate',
  RESUME: 'resume',
  PORTFOLIO: 'portfolio',
  CERTIFICATION: 'certification',
  OTHER: 'other'
};

const DOCUMENT_LABELS = {
  [DOCUMENT_TYPES.NATIONAL_ID]: 'National ID',
  [DOCUMENT_TYPES.DRIVERS_LICENSE]: 'Driver\'s License',
  [DOCUMENT_TYPES.PASSPORT]: 'Passport',
  [DOCUMENT_TYPES.BIRTH_CERTIFICATE]: 'Birth Certificate',
  [DOCUMENT_TYPES.RESUME]: 'Resume/CV',
  [DOCUMENT_TYPES.PORTFOLIO]: 'Portfolio',
  [DOCUMENT_TYPES.CERTIFICATION]: 'Professional Certificate',
  [DOCUMENT_TYPES.OTHER]: 'Other Document'
};

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const ALLOWED_FILE_TYPES = {
  images: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'],
  documents: ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  all: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
};

export default function DocumentUpload({ user, onUploadSuccess, onCancel, isOpen, requiredDocuments = [] }) {
  const [uploads, setUploads] = useState([]);
  const [dragActive, setDragActive] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState('');
  const [selectedDocumentType, setSelectedDocumentType] = useState('');
  const [showCamera, setShowCamera] = useState(false);
  const [captureType, setCaptureType] = useState('document');
  const [capturedSelfie, setCapturedSelfie] = useState(null);
  const fileInputRef = useRef(null);

  const getToken = () => {
    return localStorage.getItem('token') || sessionStorage.getItem('token');
  };

  const getRequiredDocs = () => {
    if (requiredDocuments.length > 0) {
      return requiredDocuments;
    }
    
    // Default required documents based on user type
    if (user?.user_type === 'service_provider') {
      return [
        DOCUMENT_TYPES.NATIONAL_ID,
        DOCUMENT_TYPES.RESUME,
        DOCUMENT_TYPES.CERTIFICATION
      ];
    } else {
      return [
        DOCUMENT_TYPES.NATIONAL_ID
      ];
    }
  };

  const validateFile = (file) => {
    if (file.size > MAX_FILE_SIZE) {
      return `File size must be less than ${MAX_FILE_SIZE / (1024 * 1024)}MB`;
    }

    if (!ALLOWED_FILE_TYPES.all.includes(file.type)) {
      return 'File type not supported. Please upload images (JPG, PNG) or documents (PDF, DOC, DOCX)';
    }

    return null;
  };

  const handleFileSelect = (files) => {
    if (!selectedDocumentType) {
      setError('Please select a document type first');
      return;
    }

    const fileArray = Array.from(files);
    const newUploads = [];

    for (const file of fileArray) {
      const validationError = validateFile(file);
      if (validationError) {
        setError(validationError);
        return;
      }

      // Check if this document type is already uploaded
      const existingUpload = uploads.find(upload => upload.documentType === selectedDocumentType);
      if (existingUpload) {
        setError(`A ${DOCUMENT_LABELS[selectedDocumentType]} has already been uploaded. Please remove it first to upload a new one.`);
        return;
      }

      const uploadData = {
        id: Date.now() + Math.random(),
        file,
        documentType: selectedDocumentType,
        fileName: file.name,
        fileSize: file.size,
        preview: null,
        status: 'pending'
      };

      // Create preview for images
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (e) => {
          setUploads(prev => prev.map(upload => 
            upload.id === uploadData.id 
              ? { ...upload, preview: e.target.result }
              : upload
          ));
        };
        reader.readAsDataURL(file);
      }

      newUploads.push(uploadData);
    }

    setUploads(prev => [...prev, ...newUploads]);
    setError('');
    setSelectedDocumentType(''); // Reset selection after adding files
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    handleFileSelect(e.dataTransfer.files);
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDragIn = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(true);
  };

  const handleDragOut = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
  };

  const handleFileInput = (e) => {
    handleFileSelect(e.target.files);
  };

  const openCamera = (type = 'document') => {
    setCaptureType(type);
    setShowCamera(true);
  };

  const handleCameraCapture = (capturedFile) => {
    if (captureType === 'selfie') {
      setCapturedSelfie(capturedFile);
      setShowCamera(false);
      setError('');
    } else {
      // Handle document capture
      const fileArray = [capturedFile];
      if (selectedDocumentType) {
        handleFileSelect(fileArray);
      } else {
        setError('Please select a document type first');
      }
      setShowCamera(false);
    }
  };

  const removeSelfie = () => {
    setCapturedSelfie(null);
  };

  const removeUpload = (id) => {
    setUploads(prev => prev.filter(upload => upload.id !== id));
  };

  const uploadDocuments = async () => {
    if (uploads.length === 0) {
      setError('Please select at least one document to upload');
      return;
    }

    setIsUploading(true);
    setError('');
    setUploadProgress(0);

    try {
      const token = getToken();
      const uploadPromises = uploads.map(async (upload, index) => {
        const formData = new FormData();
        formData.append('file', upload.file);
        formData.append('document_type', upload.documentType);
        formData.append('user_id', user.id);
        
        // Add selfie if captured for identity verification documents
        if (capturedSelfie && ['national_id', 'drivers_license', 'passport'].includes(upload.documentType)) {
          formData.append('selfie', capturedSelfie);
        }

        const response = await fetch(`${API_BASE_URL}/documents/upload`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
          },
          body: formData
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.message || `Failed to upload ${upload.fileName}`);
        }

        const result = await response.json();
        
        // Update progress
        setUploadProgress(((index + 1) / uploads.length) * 100);
        
        return {
          ...upload,
          status: 'uploaded',
          uploadedData: result
        };
      });

      const results = await Promise.all(uploadPromises);
      
      setUploads(results);
      
      // Call success callback
      if (onUploadSuccess) {
        onUploadSuccess(results);
      }

      setTimeout(() => {
        onCancel && onCancel();
      }, 2000);

    } catch (error) {
      console.error('Upload error:', error);
      setError(error.message || 'Failed to upload documents. Please try again.');
    } finally {
      setIsUploading(false);
    }
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getFileIcon = (fileType) => {
    if (fileType.startsWith('image/')) return '🖼️';
    if (fileType === 'application/pdf') return '📄';
    if (fileType.includes('word')) return '📝';
    return '📁';
  };

  const isDocumentUploaded = (docType) => {
    return uploads.some(upload => upload.documentType === docType);
  };

  const getRemainingRequiredDocs = () => {
    const required = getRequiredDocs();
    return required.filter(docType => !isDocumentUploaded(docType));
  };

  if (!isOpen) return null;

  return (
    <div className="document-upload-modal">
      <div className="document-upload-content">
        <div className="document-upload-header">
          <h2>📋 Upload Identity Documents</h2>
          <button className="close-btn" onClick={onCancel} disabled={isUploading}>×</button>
        </div>

        {error && <div className="error-message">{error}</div>}

        {/* Required Documents Info */}
        <div className="required-docs-info">
          <h3>Required Documents for {user?.user_type === 'service_provider' ? 'Service Providers' : 'Service Seekers'}</h3>
          <div className="required-docs-list">
            {getRequiredDocs().map(docType => (
              <div key={docType} className={`required-doc-item ${isDocumentUploaded(docType) ? 'uploaded' : ''}`}>
                <span className="doc-icon">{isDocumentUploaded(docType) ? '✅' : '📋'}</span>
                <span className="doc-name">{DOCUMENT_LABELS[docType]}</span>
                {docType === DOCUMENT_TYPES.NATIONAL_ID && (
                  <span className="doc-note">(Required for identity verification)</span>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Document Type Selection */}
        <div className="document-type-selection">
          <h3>Select Document Type</h3>
          <select 
            value={selectedDocumentType} 
            onChange={(e) => setSelectedDocumentType(e.target.value)}
            disabled={isUploading}
            className="document-type-select"
          >
            <option value="">Choose document type...</option>
            {Object.entries(DOCUMENT_LABELS).map(([value, label]) => (
              <option key={value} value={value} disabled={isDocumentUploaded(value)}>
                {label} {isDocumentUploaded(value) ? '(Already uploaded)' : ''}
              </option>
            ))}
          </select>
        </div>

        {/* Upload Area */}
        <div 
          className={`upload-area ${dragActive ? 'drag-active' : ''} ${!selectedDocumentType ? 'disabled' : ''}`}
          onDrop={handleDrop}
          onDragOver={handleDrag}
          onDragEnter={handleDragIn}
          onDragLeave={handleDragOut}
          onClick={() => selectedDocumentType && fileInputRef.current?.click()}
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept={ALLOWED_FILE_TYPES.all.join(',')}
            onChange={handleFileInput}
            style={{ display: 'none' }}
            disabled={isUploading || !selectedDocumentType}
          />
          
          <div className="upload-content">
            <div className="upload-icon">📤</div>
            {selectedDocumentType ? (
              <>
                <h3>Drop your {DOCUMENT_LABELS[selectedDocumentType].toLowerCase()} here</h3>
                <p>or click to browse files</p>
                <div className="upload-options">
                  <button 
                    type="button"
                    className="camera-btn"
                    onClick={() => openCamera('document')}
                    disabled={isUploading}
                  >
                    📷 Use Camera
                  </button>
                </div>
                <div className="file-requirements">
                  <p>Supported formats: Images (JPG, PNG), Documents (PDF, DOC, DOCX)</p>
                  <p>Maximum file size: 10MB</p>
                </div>
              </>
            ) : (
              <>
                <h3>Please select a document type first</h3>
                <p>Choose the type of document you want to upload from the dropdown above</p>
              </>
            )}
          </div>
        </div>

        {/* Selfie Capture Section */}
        {uploads.some(upload => ['national_id', 'drivers_license', 'passport'].includes(upload.documentType)) && (
          <div className="selfie-section">
            <h3>📸 Identity Verification Selfie</h3>
            <p>For identity verification, please take a selfie to match with your document.</p>
            
            {capturedSelfie ? (
              <div className="selfie-preview">
                <div className="selfie-image">
                  <img src={URL.createObjectURL(capturedSelfie)} alt="Captured Selfie" />
                  <button 
                    className="remove-selfie-btn"
                    onClick={removeSelfie}
                    disabled={isUploading}
                    title="Remove selfie"
                  >
                    ×
                  </button>
                </div>
                <div className="selfie-info">
                  <span className="selfie-name">Verification Selfie</span>
                  <span className="selfie-size">{(capturedSelfie.size / 1024).toFixed(1)} KB</span>
                  <span className="selfie-status">✅ Ready for verification</span>
                </div>
              </div>
            ) : (
              <div className="selfie-capture">
                <button 
                  type="button"
                  className="capture-selfie-btn"
                  onClick={() => openCamera('selfie')}
                  disabled={isUploading}
                >
                  📸 Take Selfie
                </button>
                <p className="selfie-note">This will be used to verify your identity with the document</p>
              </div>
            )}
          </div>
        )}

        {/* Upload Progress */}
        {isUploading && (
          <div className="upload-progress">
            <div className="progress-bar">
              <div className="progress-fill" style={{ width: `${uploadProgress}%` }}></div>
            </div>
            <span className="progress-text">Uploading... {Math.round(uploadProgress)}%</span>
          </div>
        )}

        {/* Uploaded Files List */}
        {uploads.length > 0 && (
          <div className="uploads-list">
            <h3>Documents to Upload ({uploads.length})</h3>
            <div className="uploads-grid">
              {uploads.map((upload) => (
                <div key={upload.id} className={`upload-item ${upload.status}`}>
                  <div className="upload-preview">
                    {upload.preview ? (
                      <img src={upload.preview} alt="Preview" className="file-preview" />
                    ) : (
                      <div className="file-icon">{getFileIcon(upload.file.type)}</div>
                    )}
                  </div>
                  <div className="upload-info">
                    <div className="file-name">{upload.fileName}</div>
                    <div className="file-details">
                      <span className="document-type">{DOCUMENT_LABELS[upload.documentType]}</span>
                      <span className="file-size">{formatFileSize(upload.fileSize)}</span>
                    </div>
                    <div className="upload-status">
                      {upload.status === 'pending' && <span className="status pending">📤 Ready to upload</span>}
                      {upload.status === 'uploaded' && <span className="status uploaded">✅ Uploaded successfully</span>}
                    </div>
                  </div>
                  {upload.status === 'pending' && (
                    <button 
                      className="remove-btn"
                      onClick={() => removeUpload(upload.id)}
                      disabled={isUploading}
                    >
                      ×
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="document-upload-actions">
          <button 
            type="button" 
            onClick={onCancel} 
            className="btn-secondary"
            disabled={isUploading}
          >
            Cancel
          </button>
          <button 
            type="button" 
            onClick={uploadDocuments}
            className="btn-primary"
            disabled={uploads.length === 0 || isUploading}
          >
            {isUploading ? 'Uploading...' : `Upload ${uploads.length} Document${uploads.length !== 1 ? 's' : ''}`}
          </button>
        </div>

        {/* Upload Success Message */}
        {uploads.length > 0 && uploads.every(upload => upload.status === 'uploaded') && (
          <div className="success-message">
            <h3>✅ Documents uploaded successfully!</h3>
            <p>Your documents have been submitted for verification. You will be notified once the review is complete.</p>
            {getRemainingRequiredDocs().length > 0 && (
              <p className="remaining-docs">
                Still need to upload: {getRemainingRequiredDocs().map(docType => DOCUMENT_LABELS[docType]).join(', ')}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Camera Capture Component */}
      <CameraCapture
        isOpen={showCamera}
        captureType={captureType}
        onCapture={handleCameraCapture}
        onCancel={() => setShowCamera(false)}
      />
    </div>
  );
}