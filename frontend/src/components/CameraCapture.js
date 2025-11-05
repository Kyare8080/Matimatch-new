import React, { useState, useRef, useEffect } from 'react';
import './CameraCapture.css';

const CameraCapture = ({ onCapture, onCancel, isOpen, captureType = 'document' }) => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState('');
  const [isCapturing, setIsCapturing] = useState(false);
  const [devices, setDevices] = useState([]);
  const [selectedDevice, setSelectedDevice] = useState('');
  const [flashMode, setFlashMode] = useState(false);

  // Get available camera devices
  useEffect(() => {
    if (isOpen) {
      initializeDevices();
    }
    return () => {
      stopCamera();
    };
  }, [isOpen]);

  const initializeDevices = async () => {
    try {
      // Request permissions first
      await navigator.mediaDevices.getUserMedia({ video: true });
      
      const deviceList = await navigator.mediaDevices.enumerateDevices();
      const videoDevices = deviceList.filter(device => device.kind === 'videoinput');
      
      setDevices(videoDevices);
      
      // Select back camera for documents, front camera for selfies
      const preferredDevice = captureType === 'selfie' 
        ? videoDevices.find(device => device.label.toLowerCase().includes('front'))
        : videoDevices.find(device => device.label.toLowerCase().includes('back') || device.label.toLowerCase().includes('rear'));
      
      if (preferredDevice) {
        setSelectedDevice(preferredDevice.deviceId);
        startCamera(preferredDevice.deviceId);
      } else if (videoDevices.length > 0) {
        setSelectedDevice(videoDevices[0].deviceId);
        startCamera(videoDevices[0].deviceId);
      }
    } catch (error) {
      handleCameraError(error);
    }
  };

  const startCamera = async (deviceId) => {
    try {
      setError('');
      
      const constraints = {
        video: {
          deviceId: deviceId ? { exact: deviceId } : undefined,
          width: { ideal: captureType === 'document' ? 1920 : 1280 },
          height: { ideal: captureType === 'document' ? 1080 : 720 },
          facingMode: captureType === 'selfie' ? 'user' : 'environment'
        }
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.onloadedmetadata = () => {
          videoRef.current.play();
          setIsStreaming(true);
        };
      }
      
    } catch (error) {
      handleCameraError(error);
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const tracks = videoRef.current.srcObject.getTracks();
      tracks.forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
    setIsStreaming(false);
  };

  const handleCameraError = (error) => {
    console.error('Camera error:', error);
    
    let errorMessage = 'Camera access failed. ';
    
    switch (error.name) {
      case 'NotAllowedError':
        errorMessage += 'Please allow camera permissions and try again.';
        break;
      case 'NotFoundError':
        errorMessage += 'No camera found on this device.';
        break;
      case 'NotSupportedError':
        errorMessage += 'Camera is not supported by this browser.';
        break;
      case 'OverconstrainedError':
        errorMessage += 'Camera constraints could not be satisfied.';
        break;
      case 'SecurityError':
        errorMessage += 'Camera access blocked for security reasons.';
        break;
      case 'AbortError':
        errorMessage += 'Camera operation was aborted.';
        break;
      default:
        errorMessage += error.message || 'Unknown camera error occurred.';
    }
    
    setError(errorMessage);
    setIsStreaming(false);
  };

  const capturePhoto = async () => {
    if (!videoRef.current || !canvasRef.current) {
      setError('Camera not ready. Please try again.');
      return;
    }

    try {
      setIsCapturing(true);
      
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const context = canvas.getContext('2d');
      
      // Set canvas dimensions to match video
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      
      // Apply flash effect if enabled
      if (flashMode) {
        document.body.style.background = 'white';
        setTimeout(() => {
          document.body.style.background = '';
        }, 100);
      }
      
      // Draw video frame to canvas
      context.drawImage(video, 0, 0);
      
      // Convert to blob with high quality
      canvas.toBlob((blob) => {
        if (blob) {
          const file = new File([blob], `${captureType}_${Date.now()}.jpg`, {
            type: 'image/jpeg',
            lastModified: Date.now()
          });
          
          onCapture(file);
          stopCamera();
        } else {
          setError('Failed to capture photo. Please try again.');
        }
        setIsCapturing(false);
      }, 'image/jpeg', 0.95);
      
    } catch (error) {
      console.error('Capture error:', error);
      setError('Failed to capture photo: ' + error.message);
      setIsCapturing(false);
    }
  };

  const switchCamera = (deviceId) => {
    if (deviceId !== selectedDevice) {
      stopCamera();
      setSelectedDevice(deviceId);
      startCamera(deviceId);
    }
  };

  const handleRetake = () => {
    setError('');
    if (!isStreaming && selectedDevice) {
      startCamera(selectedDevice);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="camera-capture-modal">
      <div className="camera-capture-content">
        <div className="camera-header">
          <h2>📷 {captureType === 'selfie' ? 'Take Selfie' : 'Capture Document'}</h2>
          <button className="close-btn" onClick={onCancel} disabled={isCapturing}>×</button>
        </div>

        {error && (
          <div className="error-message">
            <p>{error}</p>
            <div className="error-actions">
              <button onClick={handleRetake} className="btn-retry">Try Again</button>
              <button onClick={onCancel} className="btn-cancel">Cancel</button>
            </div>
          </div>
        )}

        {!error && (
          <>
            <div className="camera-container">
              <video 
                ref={videoRef}
                className={`camera-video ${captureType}`}
                playsInline
                muted
                style={{ display: isStreaming ? 'block' : 'none' }}
              />
              
              <canvas 
                ref={canvasRef}
                style={{ display: 'none' }}
              />
              
              {!isStreaming && (
                <div className="camera-loading">
                  <div className="loading-spinner"></div>
                  <p>Initializing camera...</p>
                </div>
              )}
              
              {/* Camera overlay guides */}
              {isStreaming && (
                <div className={`camera-overlay ${captureType}`}>
                  {captureType === 'document' && (
                    <div className="document-guide">
                      <div className="guide-corners">
                        <div className="corner top-left"></div>
                        <div className="corner top-right"></div>
                        <div className="corner bottom-left"></div>
                        <div className="corner bottom-right"></div>
                      </div>
                      <p className="guide-text">Position document within the frame</p>
                    </div>
                  )}
                  
                  {captureType === 'selfie' && (
                    <div className="selfie-guide">
                      <div className="face-circle"></div>
                      <p className="guide-text">Center your face in the circle</p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Camera Controls */}
            {isStreaming && (
              <div className="camera-controls">
                {/* Device Selection */}
                {devices.length > 1 && (
                  <div className="camera-selection">
                    <select 
                      value={selectedDevice} 
                      onChange={(e) => switchCamera(e.target.value)}
                      disabled={isCapturing}
                    >
                      {devices.map((device, index) => (
                        <option key={device.deviceId} value={device.deviceId}>
                          {device.label || `Camera ${index + 1}`}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Flash Toggle */}
                <button 
                  className={`flash-btn ${flashMode ? 'active' : ''}`}
                  onClick={() => setFlashMode(!flashMode)}
                  disabled={isCapturing}
                  title="Toggle Flash"
                >
                  ⚡
                </button>

                {/* Capture Button */}
                <button 
                  className="capture-btn"
                  onClick={capturePhoto}
                  disabled={isCapturing}
                >
                  {isCapturing ? (
                    <div className="capturing">
                      <div className="capture-spinner"></div>
                      Capturing...
                    </div>
                  ) : (
                    <>
                      <div className="capture-circle"></div>
                      Capture
                    </>
                  )}
                </button>

                {/* Cancel Button */}
                <button 
                  className="cancel-capture-btn"
                  onClick={onCancel}
                  disabled={isCapturing}
                >
                  Cancel
                </button>
              </div>
            )}

            {/* Instructions */}
            <div className="capture-instructions">
              {captureType === 'document' && (
                <div className="instructions">
                  <h4>📋 Document Capture Tips:</h4>
                  <ul>
                    <li>Ensure good lighting and avoid shadows</li>
                    <li>Keep the document flat and fully visible</li>
                    <li>Avoid glare and reflections</li>
                    <li>Make sure text is clear and readable</li>
                  </ul>
                </div>
              )}
              
              {captureType === 'selfie' && (
                <div className="instructions">
                  <h4>🤳 Selfie Capture Tips:</h4>
                  <ul>
                    <li>Ensure your face is well-lit</li>
                    <li>Look directly at the camera</li>
                    <li>Remove glasses if possible</li>
                    <li>Keep a neutral expression</li>
                  </ul>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default CameraCapture;