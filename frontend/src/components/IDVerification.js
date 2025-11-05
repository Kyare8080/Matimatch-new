import React, { useState } from 'react';
import WebcamCapture from './WebcamCapture';
import './IDVerification.css';

const IDVerification = ({ onVerificationComplete, userId }) => {
  const [currentStep, setCurrentStep] = useState(1); // 1: ID Upload, 2: Selfie Capture, 3: Verification
  const [idImage, setIdImage] = useState(null);
  const [idType, setIdType] = useState('');
  const [selfieImage, setSelfieImage] = useState(null);
  const [showWebcam, setShowWebcam] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationResult, setVerificationResult] = useState(null);
  const [error, setError] = useState(null);

  const ID_TYPES = [
    'PRC License',
    'SSS ID',
    'Drivers License',
    'UMID',
    'Passport',
    'Postal ID',
    'National ID'
  ];

  // Handle ID image upload
  const handleIdUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      setError('Please upload a valid image file');
      return;
    }

    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      setError('Image size must be less than 10MB');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setIdImage(reader.result);
      setError(null);
    };
    reader.readAsDataURL(file);
  };

  // Remove uploaded ID
  const removeIdImage = () => {
    setIdImage(null);
    setIdType('');
  };

  // Handle selfie capture from webcam
  const handleSelfieCapture = (imageData) => {
    setSelfieImage(imageData);
    setShowWebcam(false);
    setError(null);
  };

  // Remove captured selfie
  const removeSelfie = () => {
    setSelfieImage(null);
  };

  // Proceed to next step
  const handleNextStep = () => {
    if (currentStep === 1) {
      if (!idImage) {
        setError('Please upload your government-issued ID');
        return;
      }
      if (!idType) {
        setError('Please select your ID type');
        return;
      }
      setCurrentStep(2);
      setError(null);
    } else if (currentStep === 2) {
      if (!selfieImage) {
        setError('Please take a selfie to verify your identity');
        return;
      }
      performVerification();
    }
  };

  // Go back to previous step
  const handlePreviousStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
      setError(null);
      setVerificationResult(null);
    }
  };

  // Perform face verification
  const performVerification = async () => {
    setIsVerifying(true);
    setCurrentStep(3);
    setError(null);

    try {
      const response = await fetch('http://localhost:5000/api/face-verification/verify-base64', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          id_image: idImage.split(',')[1], // Remove data URL prefix
          selfie_image: selfieImage.split(',')[1], // Remove data URL prefix
          user_id: userId || 'anonymous'
        }),
      });

      const data = await response.json();

      if (data.success) {
        setVerificationResult(data.verification);

        // Call parent callback with verification result
        if (onVerificationComplete) {
          onVerificationComplete({
            success: data.verification.match,
            confidence: data.verification.confidence,
            distance: data.verification.distance,
            idType: idType,
            verified: data.verification.match
          });
        }
      } else {
        setError(data.error || 'Verification failed. Please try again.');
        setCurrentStep(2);
      }
    } catch (err) {
      console.error('Verification error:', err);
      setError('Unable to verify identity. Please check if the face verification service is running.');
      setCurrentStep(2);
    } finally {
      setIsVerifying(false);
    }
  };

  // Retry verification
  const handleRetry = () => {
    setIdImage(null);
    setIdType('');
    setSelfieImage(null);
    setCurrentStep(1);
    setVerificationResult(null);
    setError(null);
  };

  return (
    <div className="id-verification-container">
      <div className="verification-progress">
        <div className={`progress-step ${currentStep >= 1 ? 'active' : ''} ${currentStep > 1 ? 'completed' : ''}`}>
          <div className="step-number">1</div>
          <div className="step-label">Upload ID</div>
        </div>
        <div className={`progress-line ${currentStep > 1 ? 'completed' : ''}`}></div>
        <div className={`progress-step ${currentStep >= 2 ? 'active' : ''} ${currentStep > 2 ? 'completed' : ''}`}>
          <div className="step-number">2</div>
          <div className="step-label">Take Selfie</div>
        </div>
        <div className={`progress-line ${currentStep > 2 ? 'completed' : ''}`}></div>
        <div className={`progress-step ${currentStep >= 3 ? 'active' : ''}`}>
          <div className="step-number">3</div>
          <div className="step-label">Verify</div>
        </div>
      </div>

      {error && (
        <div className="verification-error">
          <span className="error-icon">⚠️</span>
          <span>{error}</span>
        </div>
      )}

      {/* Step 1: ID Upload */}
      {currentStep === 1 && (
        <div className="verification-step">
          <h2 className="step-title">Upload Government-Issued ID</h2>
          <p className="step-description">
            Please upload a clear photo of your valid government-issued ID
          </p>

          <div className="id-type-selector">
            <label htmlFor="id-type">ID Type *</label>
            <select
              id="id-type"
              value={idType}
              onChange={(e) => setIdType(e.target.value)}
              className="id-type-select"
            >
              <option value="">Select ID Type</option>
              {ID_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>

          {!idImage ? (
            <div className="upload-area">
              <input
                type="file"
                id="id-upload"
                accept="image/*"
                onChange={handleIdUpload}
                className="file-input"
              />
              <label htmlFor="id-upload" className="upload-label">
                <div className="upload-icon">📄</div>
                <div className="upload-text">
                  <strong>Click to upload</strong> or drag and drop
                </div>
                <div className="upload-hint">PNG, JPG, JPEG or WebP (max 10MB)</div>
              </label>
            </div>
          ) : (
            <div className="image-preview">
              <img src={idImage} alt="Government ID" />
              <button className="remove-image-btn" onClick={removeIdImage}>
                Remove
              </button>
            </div>
          )}

          <div className="id-requirements">
            <h4>Requirements:</h4>
            <ul>
              <li>✓ Government-issued ID must be valid and not expired</li>
              <li>✓ Photo must be clear and all details visible</li>
              <li>✓ Ensure your face is clearly visible on the ID</li>
              <li>✓ Avoid glare and shadows</li>
            </ul>
          </div>
        </div>
      )}

      {/* Step 2: Selfie Capture */}
      {currentStep === 2 && (
        <div className="verification-step">
          <h2 className="step-title">Take a Selfie</h2>
          <p className="step-description">
            We'll compare this selfie with your ID photo to verify your identity
          </p>

          {!selfieImage ? (
            <div className="selfie-capture-area">
              <div className="selfie-icon">🤳</div>
              <p>Position your face clearly and ensure good lighting</p>
              <button
                className="open-camera-btn"
                onClick={() => setShowWebcam(true)}
              >
                📸 Open Camera
              </button>
            </div>
          ) : (
            <div className="image-preview">
              <img src={selfieImage} alt="Selfie" />
              <button className="remove-image-btn" onClick={removeSelfie}>
                Retake
              </button>
            </div>
          )}

          <div className="selfie-tips">
            <h4>Tips for best results:</h4>
            <ul>
              <li>✓ Look directly at the camera</li>
              <li>✓ Remove glasses and hats if possible</li>
              <li>✓ Ensure your face is well-lit</li>
              <li>✓ Keep a neutral expression</li>
            </ul>
          </div>
        </div>
      )}

      {/* Step 3: Verification Result */}
      {currentStep === 3 && (
        <div className="verification-step">
          {isVerifying ? (
            <div className="verification-loading">
              <div className="loading-spinner-large"></div>
              <h2>Verifying Your Identity...</h2>
              <p>This may take a few moments</p>
            </div>
          ) : verificationResult ? (
            <div className={`verification-result ${verificationResult.match ? 'success' : 'failed'}`}>
              <div className="result-icon">
                {verificationResult.match ? '✓' : '✗'}
              </div>
              <h2>
                {verificationResult.match
                  ? 'Verification Successful!'
                  : 'Verification Failed'}
              </h2>
              <p>
                {verificationResult.match
                  ? 'Your identity has been successfully verified'
                  : 'The face in your selfie does not match your ID photo'}
              </p>

              <div className="verification-details">
                <div className="detail-item">
                  <span className="detail-label">Confidence:</span>
                  <span className="detail-value">
                    {verificationResult.confidence.toFixed(1)}%
                  </span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Match Distance:</span>
                  <span className="detail-value">
                    {verificationResult.distance.toFixed(4)}
                  </span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Threshold:</span>
                  <span className="detail-value">
                    {verificationResult.threshold}
                  </span>
                </div>
              </div>

              {!verificationResult.match && (
                <button className="retry-verification-btn" onClick={handleRetry}>
                  Try Again
                </button>
              )}
            </div>
          ) : null}
        </div>
      )}

      {/* Navigation Buttons */}
      {currentStep < 3 && (
        <div className="verification-actions">
          {currentStep > 1 && (
            <button className="verification-btn back-btn" onClick={handlePreviousStep}>
              ← Back
            </button>
          )}
          <button
            className="verification-btn next-btn"
            onClick={handleNextStep}
            disabled={
              (currentStep === 1 && (!idImage || !idType)) ||
              (currentStep === 2 && !selfieImage)
            }
          >
            {currentStep === 2 ? 'Verify Identity' : 'Next →'}
          </button>
        </div>
      )}

      {/* Webcam Modal */}
      {showWebcam && (
        <WebcamCapture
          onCapture={handleSelfieCapture}
          onClose={() => setShowWebcam(false)}
          title="Take Your Selfie"
        />
      )}
    </div>
  );
};

export default IDVerification;
