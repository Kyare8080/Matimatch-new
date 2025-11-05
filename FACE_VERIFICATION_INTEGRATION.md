# Face Verification Integration Guide

This guide explains how to integrate the face matching verification feature into MatiMatch's signup process.

## Overview

The face verification system compares a user's government-issued ID photo with a live selfie to prevent impersonation. It uses:
- **Frontend**: React components (`WebcamCapture`, `IDVerification`)
- **Backend**: Node.js Express routes (`/api/face-verification`)
- **Microservice**: Python Flask service with face_recognition library

## Architecture

```
┌─────────────────┐
│   Frontend      │
│  (React App)    │
└────────┬────────┘
         │ HTTP POST
         ▼
┌─────────────────┐
│  Node.js API    │
│  (Express)      │
└────────┬────────┘
         │ HTTP POST (base64 images)
         ▼
┌─────────────────┐
│  Python Service │
│  (Flask + dlib) │
└─────────────────┘
```

## Components Created

### Frontend Components

1. **WebcamCapture.js** - `frontend/src/components/WebcamCapture.js`
   - Captures live selfie using browser's camera API
   - Provides retake functionality
   - Returns base64 encoded image
   - **Props:**
     - `onCapture(imageBase64)` - Callback when photo is confirmed
     - `onClose()` - Callback when modal is closed
     - `title` - Modal title (default: "Take Selfie")

2. **IDVerification.js** - `frontend/src/components/IDVerification.js`
   - Complete 3-step verification flow:
     1. Upload government ID
     2. Take selfie
     3. Show verification result
   - **Props:**
     - `onVerificationComplete(result)` - Callback with verification result
     - `userId` - Optional user ID for logging

3. **WebcamCapture.css** - Styling for webcam component
4. **IDVerification.css** - Styling for ID verification component

### Backend Routes

**File**: `backend/routes/faceVerification.js`

Endpoints:
- `POST /api/face-verification/verify` - File upload verification
- `POST /api/face-verification/verify-base64` - Base64 image verification
- `GET /api/face-verification/health` - Service health check
- `GET /api/face-verification/metrics` - Verification metrics

### Python Microservice

**Directory**: `backend/face_recognition_service/`

Files:
- `app.py` - Flask server with face matching logic
- `requirements.txt` - Python dependencies
- `README.md` - Setup instructions

Endpoints:
- `POST /verify-face` - Compare ID and selfie images
- `GET /health` - Health check
- `GET /metrics` - Accuracy metrics (TPR, FPR, Precision, Recall, F1, Accuracy)
- `POST /update-metrics` - Update metrics with ground truth

### Database Migration

**File**: `backend/migrations/create_id_verification_table.sql`

Tables created:
- `id_verification_logs` - Stores all verification attempts
- `verification_config` - Configurable thresholds
- Adds columns to `users` table:
  - `id_verified`
  - `id_verification_date`
  - `id_type`

## Integration Options

### Option 1: Add as Step 1.5 (Between OCR and Personal Info)

This approach adds face verification immediately after OCR ID upload.

```javascript
// In ServiceSeekerSignupPage.js or ServiceProviderSignupPage.js

import IDVerification from '../components/IDVerification';

// Update step flow
const [currentStep, setCurrentStep] = useState(1);
// 1 = OCR Upload
// 1.5 = Face Verification (NEW)
// 2 = Personal Info
// 3 = Document Verification

// Add state for verification result
const [faceVerificationResult, setFaceVerificationResult] = useState(null);

// Handle verification completion
const handleFaceVerificationComplete = (result) => {
  setFaceVerificationResult(result);
  if (result.success) {
    setCurrentStep(2); // Proceed to personal info
  } else {
    setError('Face verification failed. Please try again.');
  }
};

// In JSX:
{currentStep === 1.5 && (
  <div className="form-step">
    <IDVerification
      onVerificationComplete={handleFaceVerificationComplete}
      userId={formData.email}
    />
  </div>
)}
```

### Option 2: Replace Step 3 (Replace VerificationUpload)

This approach replaces the current verification upload with face verification.

```javascript
{currentStep === 3 && (
  <div className="form-step">
    <IDVerification
      onVerificationComplete={(result) => {
        if (result.success) {
          // Proceed with registration
          handleSubmit();
        } else {
          setError('Face verification required to complete registration');
        }
      }}
      userId={formData.email}
    />
  </div>
)}
```

### Option 3: Add as Optional Enhancement Step

Make face verification optional but encouraged.

```javascript
const [skipFaceVerification, setSkipFaceVerification] = useState(false);

{currentStep === 1.5 && !skipFaceVerification && (
  <div className="form-step">
    <IDVerification
      onVerificationComplete={handleFaceVerificationComplete}
      userId={formData.email}
    />
    <button onClick={() => {
      setSkipFaceVerification(true);
      setCurrentStep(2);
    }}>
      Skip for Now (Not Recommended)
    </button>
  </div>
)}
```

## Setup Instructions

### 1. Install Python Dependencies

```bash
cd backend/face_recognition_service
python -m venv venv

# Windows
venv\Scripts\activate

# Linux/Mac
source venv/bin/activate

pip install -r requirements.txt
```

### 2. Run Database Migration

```bash
mysql -u root -p matimatch_db < backend/migrations/create_id_verification_table.sql
```

### 3. Start Python Face Recognition Service

```bash
cd backend/face_recognition_service
venv/Scripts/activate  # or source venv/bin/activate
python app.py
```

The service will start on `http://localhost:5001`

### 4. Start Node.js Backend

```bash
cd backend
npm start
```

The API will be available at `http://localhost:5000`

### 5. Start React Frontend

```bash
cd frontend
npm start
```

## Environment Variables

Add to `backend/.env`:

```env
FACE_SERVICE_URL=http://localhost:5001
```

Add to `frontend/.env`:

```env
REACT_APP_API_URL=http://localhost:5000/api
```

## Testing

### Test with Sample Data

1. Prepare two images:
   - A government ID with a clear face photo
   - A selfie of the same person

2. Upload the ID in Step 1
3. Take/upload the selfie in Step 2
4. View verification result in Step 3

### Check Service Health

```bash
# Check Python service
curl http://localhost:5001/health

# Check Node.js integration
curl http://localhost:5000/api/face-verification/health
```

### View Metrics

```bash
curl http://localhost:5000/api/face-verification/metrics
```

## Verification Metrics

The system tracks:
- **True Positive Rate (TPR)**: Correctly identified genuine matches
- **False Positive Rate (FPR)**: Incorrectly identified non-matches as matches
- **Precision**: Accuracy of positive predictions
- **Recall**: Coverage of actual positive cases
- **F1-Score**: Harmonic mean of precision and recall
- **Accuracy**: Overall correct predictions

## Threshold Configuration

Default threshold: `0.6` (Euclidean distance)

- **Lower threshold** (e.g., 0.4): Stricter matching, fewer false positives
- **Higher threshold** (e.g., 0.7): Looser matching, fewer false negatives

Adjust in `backend/face_recognition_service/app.py`:

```python
FACE_MATCH_THRESHOLD = 0.6  # Adjust as needed
```

Or configure in database:

```sql
UPDATE verification_config
SET config_value = '0.5'
WHERE config_key = 'face_match_threshold';
```

## Security Considerations

1. **HTTPS in Production**: Always use HTTPS for image transmission
2. **Rate Limiting**: Implement rate limiting on verification endpoints
3. **Image Storage**: Delete images after verification (current implementation)
4. **Service Isolation**: Run Python service behind firewall, only accessible from Node.js backend
5. **Logging**: Never log actual images, only metadata and results

## Troubleshooting

### Python Service Won't Start

**Issue**: `ImportError: No module named face_recognition`
**Solution**: Ensure virtual environment is activated and dependencies installed

**Issue**: `dlib installation failed`
**Solution**: Install CMake and Visual Studio Build Tools (Windows) or build-essential (Linux)

### Webcam Access Denied

**Issue**: Browser blocks camera access
**Solution**:
- Ensure HTTPS in production
- Check browser permissions
- On Chrome: chrome://settings/content/camera

### Verification Always Fails

**Issue**: Distance always above threshold
**Solution**:
- Check image quality (lighting, focus, resolution)
- Verify both images contain clear face photos
- Adjust threshold if needed
- Check Python service logs for errors

### Cannot Connect to Face Service

**Issue**: `Face verification service is unavailable`
**Solution**:
- Ensure Python service is running on port 5001
- Check `FACE_SERVICE_URL` in backend .env
- Verify no firewall blocking localhost:5001

## Future Enhancements

1. **Liveness Detection**: Add blink detection to prevent photo spoofing
2. **Multiple Faces**: Handle multiple faces in ID image
3. **ID Validation**: Verify ID authenticity using OCR
4. **Fallback Manual Review**: Queue failed verifications for admin review
5. **Progressive Enhancement**: Cache extracted face encodings for future verification
6. **Analytics Dashboard**: Admin panel to view verification statistics

## API Response Examples

### Successful Verification

```json
{
  "success": true,
  "verification": {
    "match": true,
    "confidence": 87.5,
    "distance": 0.42,
    "threshold": 0.6,
    "timestamp": "2025-10-19T12:34:56"
  },
  "message": "Face verified successfully"
}
```

### Failed Verification

```json
{
  "success": true,
  "verification": {
    "match": false,
    "confidence": 42.3,
    "distance": 0.78,
    "threshold": 0.6,
    "timestamp": "2025-10-19T12:34:56"
  },
  "message": "Faces do not match"
}
```

### Error Response

```json
{
  "success": false,
  "error": "No face detected in image",
  "stage": "id_extraction"
}
```

## Support

For issues or questions:
1. Check Python service logs
2. Check Node.js backend logs
3. Review browser console for frontend errors
4. Verify all services are running and accessible

---

**Implementation Status**: ✅ Backend Complete | ✅ Frontend Components Complete | ⏳ Integration Pending
