import React, { useState, useRef, useCallback, useMemo } from 'react';
import './VerificationUpload.css';

const VerificationUpload = ({
  userType = 'service_seeker',
  onFilesChange,
  onValidationError,
  disabled = false,
  className = ''
}) => {
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [dragActive, setDragActive] = useState(false);
  const [errors, setErrors] = useState([]);
  const fileInputRefs = useRef({});

  // Verification requirements based on user type
  const getVerificationRequirements = useCallback(() => {
    if (userType === 'service_provider') {
      return [
        {
          type: 'government_id',
          category: 'identity',
          title: 'Government ID (Front & Back)',
          required: true,
          primary: true,
          description: 'Upload clear photos of front and back of your government ID',
          instructions: 'Accepted: National ID, Driver\'s License, Passport, PRC ID, SSS ID, UMID',
          maxFiles: 2,
          acceptedFormats: ['.jpg', '.jpeg', '.png'],
          maxSize: 10 // MB
        },
        {
          type: 'selfie_with_id',
          category: 'identity',
          title: 'Selfie with ID',
          required: true,
          primary: true,
          description: 'Take a selfie holding your ID next to your face',
          instructions: 'Ensure both your face and ID are clearly visible and readable',
          maxFiles: 1,
          acceptedFormats: ['.jpg', '.jpeg', '.png'],
          maxSize: 10
        },
        {
          type: 'resume_cv',
          category: 'professional',
          title: 'Resume/CV',
          required: true,
          primary: false,
          description: 'Upload your current resume or curriculum vitae',
          instructions: 'Highlight your skills and experience relevant to your services',
          maxFiles: 1,
          acceptedFormats: ['.pdf', '.jpg', '.jpeg', '.png'],
          maxSize: 10
        },
        {
          type: 'skills_certificates',
          category: 'professional',
          title: 'Skills Certificates (Optional)',
          required: false,
          primary: false,
          description: 'Upload relevant certifications or training certificates',
          instructions: 'Any licenses, certificates, or training related to your skills',
          maxFiles: 5,
          acceptedFormats: ['.pdf', '.jpg', '.jpeg', '.png'],
          maxSize: 10
        },
        {
          type: 'nbi_clearance',
          category: 'professional',
          title: 'NBI Clearance (Optional)',
          required: false,
          primary: false,
          description: 'National Bureau of Investigation clearance for additional trust',
          instructions: 'Recent NBI clearance (within 6 months preferred)',
          maxFiles: 1,
          acceptedFormats: ['.pdf', '.jpg', '.jpeg', '.png'],
          maxSize: 10
        },
        {
          type: 'business_permit',
          category: 'professional',
          title: 'Business Permit (Optional)',
          required: false,
          primary: false,
          description: 'Business permit if you have a registered business',
          instructions: 'Valid business permit or registration documents',
          maxFiles: 2,
          acceptedFormats: ['.pdf', '.jpg', '.jpeg', '.png'],
          maxSize: 10
        }
      ];
    } else {
      return [
        {
          type: 'government_id',
          category: 'identity',
          title: 'Government ID (Front & Back)',
          required: true,
          primary: true,
          description: 'Upload clear photos of front and back of your government ID',
          instructions: 'Accepted: National ID, Driver\'s License, Passport, PRC ID, SSS ID, UMID',
          maxFiles: 2,
          acceptedFormats: ['.jpg', '.jpeg', '.png'],
          maxSize: 10
        },
        {
          type: 'selfie_with_id',
          category: 'identity',
          title: 'Selfie with ID',
          required: true,
          primary: true,
          description: 'Take a selfie holding your ID next to your face',
          instructions: 'Ensure both your face and ID are clearly visible and readable',
          maxFiles: 1,
          acceptedFormats: ['.jpg', '.jpeg', '.png'],
          maxSize: 10
        },
        {
          type: 'proof_of_address',
          category: 'supporting',
          title: 'Proof of Address (Optional)',
          required: false,
          primary: false,
          description: 'Recent utility bill or barangay certificate',
          instructions: 'Document showing your current address (within 3 months)',
          maxFiles: 1,
          acceptedFormats: ['.pdf', '.jpg', '.jpeg', '.png'],
          maxSize: 10
        }
      ];
    }
  }, [userType]);

  const requirements = useMemo(() => getVerificationRequirements(), [getVerificationRequirements]);

  const validateFile = useCallback((file, requirement) => {
    const errors = [];

    // Check file size (convert MB to bytes)
    if (file.size > requirement.maxSize * 1024 * 1024) {
      errors.push(`File size must be less than ${requirement.maxSize}MB`);
    }

    // Check file format
    const fileExtension = '.' + file.name.split('.').pop().toLowerCase();
    if (!requirement.acceptedFormats.includes(fileExtension)) {
      errors.push(`File format must be one of: ${requirement.acceptedFormats.join(', ')}`);
    }

    return errors;
  }, []);

  const handleFileSelect = useCallback((requirement, files) => {
    const validFiles = [];
    const fileErrors = [];

    Array.from(files).forEach((file, index) => {
      const validation = validateFile(file, requirement);
      if (validation.length === 0) {
        const fileData = {
          file,
          requirementType: requirement.type,
          category: requirement.category,
          id: `${requirement.type}_${Date.now()}_${index}`,
          name: file.name,
          size: file.size,
          uploadStatus: 'pending',
          isRequired: requirement.required
        };
        validFiles.push(fileData);
      } else {
        fileErrors.push({
          fileName: file.name,
          errors: validation,
          requirementType: requirement.type
        });
      }
    });

    if (fileErrors.length > 0) {
      setErrors(prev => [...prev.filter(err => err.requirementType !== requirement.type), ...fileErrors]);
      if (onValidationError) {
        onValidationError(fileErrors);
      }
      return;
    }

    // Update uploaded files
    setUploadedFiles(prev => {
      const filtered = prev.filter(f => f.requirementType !== requirement.type);
      const updated = [...filtered, ...validFiles];

      // Notify parent component
      if (onFilesChange) {
        onFilesChange(updated);
      }

      return updated;
    });

    // Clear any previous errors for this requirement type
    setErrors(prev => prev.filter(err => err.requirementType !== requirement.type));
  }, [onFilesChange, onValidationError, validateFile]);

  const removeFile = useCallback((fileId) => {
    setUploadedFiles(prev => {
      const updated = prev.filter(f => f.id !== fileId);
      if (onFilesChange) {
        onFilesChange(updated);
      }
      return updated;
    });
  }, [onFilesChange]);

  const handleDrag = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e, requirement) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelect(requirement, e.dataTransfer.files);
    }
  }, [handleFileSelect]);

  const getFilesByType = useCallback((type) => {
    return uploadedFiles.filter(f => f.requirementType === type);
  }, [uploadedFiles]);

  const getRequiredFilesCount = useMemo(() => {
    return requirements.filter(req => req.required).length;
  }, [requirements]);

  const getUploadedRequiredFilesCount = useMemo(() => {
    return requirements.filter(req =>
      req.required && uploadedFiles.some(f => f.requirementType === req.type)
    ).length;
  }, [requirements, uploadedFiles]);

  const isComplete = useMemo(() => {
    return getRequiredFilesCount === getUploadedRequiredFilesCount;
  }, [getRequiredFilesCount, getUploadedRequiredFilesCount]);

  const formatFileSize = useCallback((bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }, []);

  return (
    <div className={`verification-upload-container ${className}`}>
      <div className="verification-header">
        <h3>🛡️ Identity Verification</h3>
        <p className="verification-subtitle">
          {userType === 'service_provider'
            ? 'As a service provider, we need to verify your identity and qualifications to build trust with potential clients.'
            : 'Please upload the following documents to verify your identity and complete your registration.'
          }
        </p>
        <div className="progress-indicator">
          <span className="progress-text">
            {getUploadedRequiredFilesCount} of {getRequiredFilesCount} required documents uploaded
          </span>
          <div className="progress-bar">
            <div
              className="progress-fill"
              style={{ width: `${(getUploadedRequiredFilesCount / getRequiredFilesCount) * 100}%` }}
            />
          </div>
        </div>
      </div>

      {errors.length > 0 && (
        <div className="upload-errors">
          <div className="error-header">
            <span>❌ Upload Issues Found:</span>
          </div>
          {errors.map((error, index) => (
            <div key={index} className="error-item">
              <strong>{error.fileName}:</strong> {error.errors.join(', ')}
            </div>
          ))}
          <button
            type="button"
            onClick={() => setErrors([])}
            className="clear-errors-btn"
          >
            Clear Errors
          </button>
        </div>
      )}

      <div className="requirements-list">
        {requirements.map((requirement) => {
          const uploadedFilesForType = getFilesByType(requirement.type);
          const hasFiles = uploadedFilesForType.length > 0;

          return (
            <div
              key={requirement.type}
              className={`requirement-item ${requirement.required ? 'required' : 'optional'} ${hasFiles ? 'completed' : ''}`}
            >
              <div className="requirement-header">
                <div className="requirement-title">
                  <span className="title">{requirement.title}</span>
                  {requirement.required && <span className="required-badge">Required</span>}
                  {hasFiles && <span className="completed-badge">✅ Uploaded</span>}
                </div>
                <div className="requirement-description">
                  {requirement.description}
                </div>
                <div className="requirement-instructions">
                  <small>💡 {requirement.instructions}</small>
                </div>
              </div>

              <div
                className={`upload-area ${dragActive ? 'drag-active' : ''} ${disabled ? 'disabled' : ''}`}
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={(e) => handleDrop(e, requirement)}
                onClick={() => fileInputRefs.current[requirement.type]?.click()}
              >
                <input
                  ref={el => fileInputRefs.current[requirement.type] = el}
                  type="file"
                  accept={requirement.acceptedFormats.join(',')}
                  multiple={requirement.maxFiles > 1}
                  onChange={(e) => handleFileSelect(requirement, e.target.files)}
                  style={{ display: 'none' }}
                  disabled={disabled}
                />

                <div className="upload-content">
                  <div className="upload-icon">
                    {requirement.type === 'government_id' && '🆔'}
                    {requirement.type === 'selfie_with_id' && '🤳'}
                    {requirement.type === 'resume_cv' && '📄'}
                    {requirement.type === 'skills_certificates' && '🏆'}
                    {requirement.type === 'nbi_clearance' && '📋'}
                    {requirement.type === 'business_permit' && '🏢'}
                    {requirement.type === 'proof_of_address' && '🏠'}
                  </div>
                  <div className="upload-text">
                    <p>Click to browse or drag and drop files here</p>
                    <small>
                      Max {requirement.maxFiles} file{requirement.maxFiles > 1 ? 's' : ''},
                      up to {requirement.maxSize}MB each
                    </small>
                    <small>Accepted formats: {requirement.acceptedFormats.join(', ')}</small>
                  </div>
                </div>
              </div>

              {uploadedFilesForType.length > 0 && (
                <div className="uploaded-files">
                  {uploadedFilesForType.map((fileData) => (
                    <div key={fileData.id} className="uploaded-file">
                      <div className="file-info">
                        <span className="file-name">{fileData.name}</span>
                        <span className="file-size">{formatFileSize(fileData.size)}</span>
                      </div>
                      <div className="file-actions">
                        <button
                          type="button"
                          onClick={() => removeFile(fileData.id)}
                          className="remove-file-btn"
                          disabled={disabled}
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {isComplete && (
        <div className="completion-message">
          <div className="success-icon">🎉</div>
          <p><strong>All required documents uploaded successfully!</strong></p>
          <small>You can still add optional documents to strengthen your verification.</small>
        </div>
      )}

      <div className="upload-notes">
        <h4>📝 Important Guidelines:</h4>
        <div className="notes-grid">
          <div className="note-item">
            <span className="note-icon">📷</span>
            <span>Ensure all documents are clear and readable</span>
          </div>
          <div className="note-item">
            <span className="note-icon">💡</span>
            <span>Take photos in good lighting without glare</span>
          </div>
          <div className="note-item">
            <span className="note-icon">👤</span>
            <span>Selfie should show both your face and ID clearly</span>
          </div>
          <div className="note-item">
            <span className="note-icon">🤖</span>
            <span>Documents will be processed using AI for verification</span>
          </div>
          <div className="note-item">
            <span className="note-icon">⏱️</span>
            <span>Processing typically takes 24-48 hours</span>
          </div>
          <div className="note-item">
            <span className="note-icon">🔒</span>
            <span>Your documents are stored securely and encrypted</span>
          </div>
        </div>
      </div>

      <div className="verification-benefits">
        <h4>✨ Benefits of Verification:</h4>
        <ul>
          <li>🛡️ Enhanced trust and credibility with other users</li>
          <li>⭐ Higher visibility in search results</li>
          <li>💼 Access to premium features and opportunities</li>
          <li>🚀 Faster booking confirmations</li>
          {userType === 'service_provider' && (
            <li>💰 Ability to charge higher rates</li>
          )}
        </ul>
      </div>
    </div>
  );
};

export default VerificationUpload;