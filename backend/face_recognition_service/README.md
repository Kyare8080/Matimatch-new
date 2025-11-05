# Face Recognition Service for MatiMatch

This microservice handles face matching for ID verification during user signup.

## Features

- **Face Detection**: Detects faces in government ID and selfie images
- **Face Encoding**: Extracts 128-dimensional facial embeddings using dlib
- **Face Comparison**: Calculates Euclidean distance between facial vectors
- **Verification Metrics**: Tracks TPR, FPR, Precision, Recall, F1-Score, and Accuracy
- **RESTful API**: Easy integration with Node.js backend

## Installation

### Prerequisites

- Python 3.8 or higher
- pip package manager
- CMake (required for dlib installation)

### Windows Installation

1. **Install CMake**:
   ```bash
   # Download and install CMake from https://cmake.org/download/
   # Or use chocolatey:
   choco install cmake
   ```

2. **Install Visual Studio Build Tools** (required for dlib):
   - Download from: https://visualstudio.microsoft.com/downloads/
   - Install "Desktop development with C++"

3. **Create virtual environment**:
   ```bash
   cd "D:\4th 1st Sem\CAPSTONE 2\Matimatch V2\backend\face_recognition_service"
   python -m venv venv
   venv\Scripts\activate
   ```

4. **Install dependencies**:
   ```bash
   pip install --upgrade pip
   pip install -r requirements.txt
   ```

### Linux/Mac Installation

```bash
# Install system dependencies
sudo apt-get update
sudo apt-get install cmake build-essential

# Create virtual environment
python3 -m venv venv
source venv/bin/activate

# Install Python dependencies
pip install -r requirements.txt
```

## Running the Service

```bash
# Activate virtual environment (if not already activated)
# Windows:
venv\Scripts\activate
# Linux/Mac:
source venv/bin/activate

# Run the service
python app.py
```

The service will start on `http://localhost:5001`

## API Endpoints

### 1. Health Check
```
GET /health
```

Response:
```json
{
  "status": "healthy",
  "service": "Face Recognition Service",
  "timestamp": "2025-10-19T12:00:00"
}
```

### 2. Verify Face
```
POST /verify-face
Content-Type: application/json
```

Request Body:
```json
{
  "id_image": "base64_encoded_id_image",
  "selfie_image": "base64_encoded_selfie_image",
  "user_id": "optional_user_identifier"
}
```

Success Response:
```json
{
  "success": true,
  "verification": {
    "match": true,
    "confidence": 85.5,
    "distance": 0.42,
    "threshold": 0.6,
    "timestamp": "2025-10-19T12:00:00"
  },
  "message": "Face verified successfully"
}
```

Error Response:
```json
{
  "success": false,
  "error": "No face detected in image",
  "stage": "id_extraction"
}
```

### 3. Get Metrics
```
GET /metrics
```

Response:
```json
{
  "success": true,
  "metrics": {
    "total_verifications": 100,
    "successful_matches": 85,
    "failed_matches": 15,
    "raw_counts": {
      "true_positives": 80,
      "false_positives": 5,
      "true_negatives": 10,
      "false_negatives": 5
    },
    "calculated_metrics": {
      "tpr": 0.94,
      "fpr": 0.33,
      "precision": 0.94,
      "recall": 0.94,
      "f1_score": 0.94,
      "accuracy": 0.90
    }
  }
}
```

### 4. Update Metrics
```
POST /update-metrics
Content-Type: application/json
```

Request Body:
```json
{
  "verification_id": "user123_verification",
  "ground_truth": true,
  "predicted_match": true
}
```

## Face Matching Algorithm

1. **Face Detection**: Detects faces using HOG (Histogram of Oriented Gradients) detector
2. **Facial Landmark Detection**: Identifies 68 facial landmarks
3. **Face Encoding**: Extracts 128-dimensional facial embedding using ResNet
4. **Distance Calculation**: Computes Euclidean distance between embeddings
5. **Matching Decision**: Distance < 0.6 threshold indicates a match

## Verification Metrics

- **TPR (True Positive Rate)**: Correctly identified genuine matches
- **FPR (False Positive Rate)**: Incorrectly identified non-matches as matches
- **Precision**: Accuracy of positive predictions
- **Recall**: Coverage of actual positive cases
- **F1-Score**: Harmonic mean of precision and recall
- **Accuracy**: Overall correct predictions

## Configuration

Edit `app.py` to adjust:

- `FACE_MATCH_THRESHOLD`: Default 0.6 (lower = stricter matching)
- `TOLERANCE`: Face recognition tolerance (default 0.6)
- `PORT`: Service port (default 5001)

## Troubleshooting

### dlib installation fails
- Ensure CMake is installed
- Install Visual Studio Build Tools with C++ support
- Try: `pip install dlib==19.22.0` (older version)

### face_recognition installation fails
- Install dlib first: `pip install dlib`
- Then install: `pip install face-recognition`

### OpenCV import error
- Try: `pip uninstall opencv-python`
- Then: `pip install opencv-python-headless`

## Security Notes

- This service should run behind a firewall
- Only allow connections from your Node.js backend
- Implement rate limiting in production
- Store verification logs securely
- Never log actual face images

## Production Deployment

For production:
1. Use Gunicorn or uWSGI instead of Flask development server
2. Set up HTTPS
3. Implement proper logging to file/database
4. Use Redis for metrics storage
5. Add authentication between services
6. Implement request validation and sanitization
