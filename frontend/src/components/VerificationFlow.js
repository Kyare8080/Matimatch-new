import React, { useState, useRef, useCallback } from 'react';
import './VerificationFlow.css';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const VerificationFlow = ({ user, isOpen, onSuccess, onCancel, userType = 'service_seeker' }) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [selectedIdType, setSelectedIdType] = useState('');
  const [uploadedIdImage, setUploadedIdImage] = useState(null);
  const [uploadedSelfie, setUploadedSelfie] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingStatus, setProcessingStatus] = useState('');
  const [error, setError] = useState('');
  const [verificationResult, setVerificationResult] = useState(null);
  
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [stream, setStream] = useState(null);

  const idTypes = [
    { value: 'National_ID', label: 'National ID (UMID)', icon: '🆔' },
    { value: 'Driver_License', label: "Driver's License", icon: '🚗' },
    { value: 'Passport', label: 'Passport', icon: '📖' },
    { value: 'PRC', label: 'PRC ID', icon: '🏥' },
    { value: 'SSS', label: 'SSS ID', icon: '🏛️' },
    { value: 'UMID', label: 'UMID Card', icon: '💳' }
  ];

  const getToken = () => {
    return localStorage.getItem('token') || sessionStorage.getItem('token');
  };

  const authenticatedFetch = async (url, options = {}) => {
    const token = getToken();
    return fetch(url, {
      ...options,
      headers: {
        'Authorization': `Bearer ${token}`,
        ...options.headers,
      },
    });
  };

  const handleIdTypeSelect = (idType) => {
    setSelectedIdType(idType);
    setCurrentStep(2);
  };

  const handleIdUpload = (event) => {
    const file = event.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setError('File size must be less than 5MB');
        return;
      }
      
      const reader = new FileReader();
      reader.onload = (e) => {
        setUploadedIdImage({
          file: file,
          preview: e.target.result
        });
        setError('');
      };
      reader.readAsDataURL(file);
    }
  };

  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ 
        video: { width: 640, height: 480 } 
      });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        setIsCameraActive(true);
      }
    } catch (error) {
      setError('Camera access denied. Please allow camera access to continue.');
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
      setIsCameraActive(false);
    }
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const canvas = canvasRef.current;
      const video = videoRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      
      const ctx = canvas.getContext('2d');
      ctx.drawImage(video, 0, 0);
      
      canvas.toBlob((blob) => {
        const file = new File([blob], 'selfie.jpg', { type: 'image/jpeg' });
        setUploadedSelfie({
          file: file,
          preview: canvas.toDataURL()
        });
        stopCamera();
      }, 'image/jpeg', 0.8);
    }
  };

  const retakeSelfie = () => {
    setUploadedSelfie(null);
    startCamera();
  };

  const processVerification = async () => {
    if (!uploadedIdImage || !uploadedSelfie) {
      setError('Please upload both ID and selfie images');
      return;
    }

    setIsProcessing(true);
    setProcessingStatus('Uploading documents...');

    try {
      const formData = new FormData();
      formData.append('user_id', user.user_id);
      formData.append('id_type', selectedIdType);
      formData.append('id_image', uploadedIdImage.file);
      formData.append('selfie_image', uploadedSelfie.file);
      formData.append('user_type', userType);

      setProcessingStatus('Processing document...');
      
      const response = await authenticatedFetch(`${API_BASE_URL}/verification/submit`, {
        method: 'POST',
        body: formData
      });

      const result = await response.json();

      if (response.ok) {
        setProcessingStatus('Verifying identity...');
        
        setTimeout(() => {
          setVerificationResult(result);
          setCurrentStep(5);
        }, 2000);
      } else {
        throw new Error(result.message || 'Verification failed');
      }
    } catch (error) {
      console.error('Verification error:', error);
      setError(error.message || 'Verification failed. Please try again.');
    } finally {
      setIsProcessing(false);
      setProcessingStatus('');
    }
  };

  const handleClose = () => {
    stopCamera();
    setCurrentStep(1);
    setSelectedIdType('');
    setUploadedIdImage(null);
    setUploadedSelfie(null);
    setError('');
    setVerificationResult(null);
    onCancel();
  };

  const handleSuccess = () => {
    stopCamera();
    onSuccess(verificationResult);
  };

  if (!isOpen) return null;

  return (
    <div className="verification-overlay">
      <div className="verification-modal">
        <div className="verification-header">
          <h2>Account Verification</h2>
          <button className="close-btn" onClick={handleClose}>×</button>
        </div>

        <div className="verification-progress">
          <div className="progress-steps">
            {[1, 2, 3, 4].map(step => (
              <div key={step} className={`step ${currentStep >= step ? 'active' : ''}`}>
                <div className="step-number">{step}</div>
                <div className="step-label">
                  {step === 1 && 'Select ID'}
                  {step === 2 && 'Upload ID'}
                  {step === 3 && 'Take Selfie'}
                  {step === 4 && 'Verify'}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="verification-content">
          {error && (
            <div className="error-message">
              {error}
            </div>
          )}

          {currentStep === 1 && (
            <div className="step-content">
              <h3>Choose Your ID Type</h3>
              <p>Select a government-issued ID for verification</p>
              <div className="id-type-grid">
                {idTypes.map(type => (
                  <button
                    key={type.value}
                    className="id-type-card"
                    onClick={() => handleIdTypeSelect(type.value)}
                  >
                    <div className="id-icon">{type.icon}</div>
                    <div className="id-label">{type.label}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {currentStep === 2 && (
            <div className="step-content">
              <h3>Upload Your {selectedIdType.replace('_', ' ')}</h3>
              <div className="upload-guidelines">
                <h4>Photo Guidelines:</h4>
                <ul>
                  <li>Take a clear photo of your ID</li>
                  <li>Ensure all text is readable</li>
                  <li>Avoid glare and shadows</li>
                  <li>Keep ID flat and within frame</li>
                </ul>
              </div>

              {!uploadedIdImage ? (
                <div className="upload-area">
                  <input
                    type="file"
                    id="id-upload"
                    accept="image/*"
                    onChange={handleIdUpload}
                    style={{ display: 'none' }}
                  />
                  <label htmlFor="id-upload" className="upload-label">
                    <div className="upload-icon">📷</div>
                    <div>Click to upload or drag and drop</div>
                    <div className="upload-subtitle">JPG, PNG only (Max 5MB)</div>
                  </label>
                </div>
              ) : (
                <div className="uploaded-preview">
                  <img src={uploadedIdImage.preview} alt="ID Preview" />
                  <div className="upload-actions">
                    <button className="btn-secondary" onClick={() => setUploadedIdImage(null)}>
                      Change Photo
                    </button>
                    <button className="btn-primary" onClick={() => setCurrentStep(3)}>
                      Continue
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {currentStep === 3 && (
            <div className="step-content">
              <h3>Take a Live Selfie</h3>
              <div className="selfie-guidelines">
                <h4>Selfie Guidelines:</h4>
                <ul>
                  <li>Look directly at the camera</li>
                  <li>Ensure good lighting</li>
                  <li>Remove glasses/hat if possible</li>
                  <li>Keep face centered in frame</li>
                </ul>
              </div>

              {!uploadedSelfie && !isCameraActive && (
                <div className="camera-area">
                  <button className="btn-primary" onClick={startCamera}>
                    Start Camera
                  </button>
                </div>
              )}

              {isCameraActive && (
                <div className="camera-view">
                  <video ref={videoRef} autoPlay playsInline />
                  <canvas ref={canvasRef} style={{ display: 'none' }} />
                  <div className="camera-controls">
                    <button className="btn-capture" onClick={capturePhoto}>
                      📷 Capture
                    </button>
                    <button className="btn-secondary" onClick={stopCamera}>
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {uploadedSelfie && (
                <div className="selfie-preview">
                  <img src={uploadedSelfie.preview} alt="Selfie Preview" />
                  <div className="selfie-actions">
                    <button className="btn-secondary" onClick={retakeSelfie}>
                      Retake
                    </button>
                    <button className="btn-primary" onClick={() => setCurrentStep(4)}>
                      Continue
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {currentStep === 4 && (
            <div className="step-content">
              <h3>Review & Submit</h3>
              <div className="review-section">
                <div className="review-item">
                  <h4>ID Type:</h4>
                  <p>{selectedIdType.replace('_', ' ')}</p>
                </div>
                <div className="review-images">
                  <div className="review-image">
                    <h4>ID Document:</h4>
                    <img src={uploadedIdImage?.preview} alt="ID" />
                  </div>
                  <div className="review-image">
                    <h4>Selfie:</h4>
                    <img src={uploadedSelfie?.preview} alt="Selfie" />
                  </div>
                </div>
              </div>
              
              {!isProcessing ? (
                <div className="submit-actions">
                  <button className="btn-secondary" onClick={() => setCurrentStep(3)}>
                    Go Back
                  </button>
                  <button className="btn-primary" onClick={processVerification}>
                    Submit for Verification
                  </button>
                </div>
              ) : (
                <div className="processing-status">
                  <div className="loading-spinner"></div>
                  <p>{processingStatus}</p>
                </div>
              )}
            </div>
          )}

          {currentStep === 5 && verificationResult && (
            <div className="step-content">
              {verificationResult.status === 'verified' && (
                <div className="success-result">
                  <div className="success-icon">✅</div>
                  <h3>Verification Successful!</h3>
                  <p>Your account has been verified successfully.</p>
                  <ul>
                    <li>Full platform access granted</li>
                    <li>Trust score increased</li>
                    <li>Can now access premium features</li>
                  </ul>
                  <button className="btn-primary" onClick={handleSuccess}>
                    Continue to Dashboard
                  </button>
                </div>
              )}

              {verificationResult.status === 'pending' && (
                <div className="pending-result">
                  <div className="pending-icon">⏳</div>
                  <h3>Under Review</h3>
                  <p>Your verification is being reviewed by our team.</p>
                  <ul>
                    <li>Review time: 24-48 hours</li>
                    <li>You'll receive email updates</li>
                    <li>Limited access until approved</li>
                  </ul>
                  <button className="btn-primary" onClick={handleSuccess}>
                    Back to Dashboard
                  </button>
                </div>
              )}

              {verificationResult.status === 'rejected' && (
                <div className="rejected-result">
                  <div className="rejected-icon">❌</div>
                  <h3>Verification Failed</h3>
                  <p>Reason: {verificationResult.reason || 'Document unclear or face mismatch'}</p>
                  <p>You can retry verification in 24 hours with better quality photos.</p>
                  <div className="retry-actions">
                    <button className="btn-secondary" onClick={handleClose}>
                      Close
                    </button>
                    <button className="btn-primary" onClick={() => setCurrentStep(1)}>
                      Try Again
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default VerificationFlow;