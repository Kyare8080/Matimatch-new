import React, { useRef, useState, useCallback, useEffect } from 'react';
import './WebcamCapture.css';

const WebcamCapture = ({ onCapture, onClose, title = "Take Selfie" }) => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [capturedImage, setCapturedImage] = useState(null);
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // Initialize webcam
  useEffect(() => {
    const startWebcam = async () => {
      try {
        setIsLoading(true);
        const mediaStream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 1280 },
            height: { ideal: 720 },
            facingMode: 'user'
          },
          audio: false
        });

        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
          setStream(mediaStream);
          setError(null);
        }
      } catch (err) {
        console.error('Error accessing webcam:', err);
        setError('Unable to access camera. Please ensure you have granted camera permissions.');
      } finally {
        setIsLoading(false);
      }
    };

    startWebcam();

    // Cleanup function to stop webcam when component unmounts
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  // Capture photo from webcam
  const capturePhoto = useCallback(() => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');

    // Set canvas dimensions to match video
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    // Draw video frame to canvas
    context.drawImage(video, 0, 0, canvas.width, canvas.height);

    // Convert canvas to base64 image
    const imageData = canvas.toDataURL('image/jpeg', 0.95);
    setCapturedImage(imageData);
  }, []);

  // Retake photo
  const retakePhoto = useCallback(() => {
    setCapturedImage(null);
  }, []);

  // Confirm and use captured photo
  const confirmPhoto = useCallback(() => {
    if (capturedImage && onCapture) {
      onCapture(capturedImage);
    }
  }, [capturedImage, onCapture]);

  // Close modal and cleanup
  const handleClose = useCallback(() => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
    }
    if (onClose) {
      onClose();
    }
  }, [stream, onClose]);

  return (
    <div className="webcam-modal-overlay">
      <div className="webcam-modal">
        <div className="webcam-header">
          <h2>{title}</h2>
          <button
            className="webcam-close-btn"
            onClick={handleClose}
            aria-label="Close"
          >
            ×
          </button>
        </div>

        <div className="webcam-content">
          {error ? (
            <div className="webcam-error">
              <div className="error-icon">📷</div>
              <p>{error}</p>
              <button className="retry-btn" onClick={() => window.location.reload()}>
                Retry
              </button>
            </div>
          ) : (
            <>
              {isLoading && (
                <div className="webcam-loading">
                  <div className="loading-spinner"></div>
                  <p>Accessing camera...</p>
                </div>
              )}

              <div className="webcam-preview" style={{ display: isLoading ? 'none' : 'block' }}>
                {!capturedImage ? (
                  <>
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="webcam-video"
                    />
                    <div className="webcam-overlay">
                      <div className="face-guide-circle"></div>
                    </div>
                  </>
                ) : (
                  <img
                    src={capturedImage}
                    alt="Captured"
                    className="captured-image"
                  />
                )}
                <canvas ref={canvasRef} style={{ display: 'none' }} />
              </div>

              <div className="webcam-instructions">
                {!capturedImage ? (
                  <p>Position your face within the circle and click capture</p>
                ) : (
                  <p>Review your photo. Retake if needed or confirm to continue.</p>
                )}
              </div>
            </>
          )}
        </div>

        {!error && !isLoading && (
          <div className="webcam-actions">
            {!capturedImage ? (
              <>
                <button className="webcam-btn cancel-btn" onClick={handleClose}>
                  Cancel
                </button>
                <button className="webcam-btn capture-btn" onClick={capturePhoto}>
                  📸 Capture Photo
                </button>
              </>
            ) : (
              <>
                <button className="webcam-btn retake-btn" onClick={retakePhoto}>
                  Retake
                </button>
                <button className="webcam-btn confirm-btn" onClick={confirmPhoto}>
                  ✓ Use This Photo
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default WebcamCapture;
