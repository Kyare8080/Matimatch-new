"""
Face Recognition Service for MatiMatch ID Verification
Compares uploaded government ID photo with live selfie using facial embeddings
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
import face_recognition
import numpy as np
import cv2
import base64
from PIL import Image
import io
import logging
from datetime import datetime
import os

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

app = Flask(__name__)
CORS(app)  # Enable CORS for requests from Node.js backend

# Configuration
FACE_MATCH_THRESHOLD = 0.6  # Distance threshold for face matching
TOLERANCE = 0.6  # Face recognition tolerance

# Metrics storage (in production, use a database)
verification_metrics = {
    'total_verifications': 0,
    'successful_matches': 0,
    'failed_matches': 0,
    'true_positives': 0,
    'false_positives': 0,
    'false_negatives': 0,
    'true_negatives': 0
}


def decode_base64_image(base64_string):
    """
    Decode base64 string to image array
    """
    try:
        # Remove data URL prefix if present
        if 'base64,' in base64_string:
            base64_string = base64_string.split('base64,')[1]

        # Decode base64 string
        image_data = base64.b64decode(base64_string)
        image = Image.open(io.BytesIO(image_data))

        # Convert to RGB if necessary
        if image.mode != 'RGB':
            image = image.convert('RGB')

        # Convert PIL image to numpy array
        image_array = np.array(image)

        return image_array
    except Exception as e:
        logger.error(f"Error decoding base64 image: {str(e)}")
        raise ValueError(f"Invalid image data: {str(e)}")


def extract_face_encoding(image_array):
    """
    Extract facial encoding from image using face_recognition library
    Returns the first face encoding found, or None if no face detected
    """
    try:
        # Detect faces in the image
        face_locations = face_recognition.face_locations(image_array)

        if len(face_locations) == 0:
            logger.warning("No face detected in image")
            return None, "No face detected in image"

        if len(face_locations) > 1:
            logger.warning(f"Multiple faces detected ({len(face_locations)}). Using the first face.")

        # Get face encodings
        face_encodings = face_recognition.face_encodings(image_array, face_locations)

        if len(face_encodings) == 0:
            return None, "Failed to extract facial features"

        # Return the first face encoding
        return face_encodings[0], None

    except Exception as e:
        logger.error(f"Error extracting face encoding: {str(e)}")
        return None, f"Error processing face: {str(e)}"


def compare_faces(id_encoding, selfie_encoding):
    """
    Compare two face encodings and calculate Euclidean distance
    Returns match status and distance
    """
    try:
        # Calculate Euclidean distance
        distance = np.linalg.norm(id_encoding - selfie_encoding)

        # Determine if faces match based on threshold
        is_match = distance < FACE_MATCH_THRESHOLD

        # Calculate confidence (inverse of distance, normalized to 0-100%)
        confidence = max(0, min(100, (1 - distance) * 100))

        logger.info(f"Face comparison - Distance: {distance:.4f}, Match: {is_match}, Confidence: {confidence:.2f}%")

        return {
            'match': is_match,
            'distance': float(distance),
            'confidence': float(confidence),
            'threshold': FACE_MATCH_THRESHOLD
        }

    except Exception as e:
        logger.error(f"Error comparing faces: {str(e)}")
        raise ValueError(f"Face comparison failed: {str(e)}")


@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'service': 'Face Recognition Service',
        'timestamp': datetime.now().isoformat()
    })


@app.route('/verify-face', methods=['POST'])
def verify_face():
    """
    Main endpoint for face verification
    Expects JSON with:
    - id_image: base64 encoded government ID image
    - selfie_image: base64 encoded selfie image
    - user_id: (optional) user identifier for logging
    """
    try:
        data = request.json

        if not data:
            return jsonify({
                'success': False,
                'error': 'No data provided'
            }), 400

        # Validate required fields
        if 'id_image' not in data or 'selfie_image' not in data:
            return jsonify({
                'success': False,
                'error': 'Both id_image and selfie_image are required'
            }), 400

        user_id = data.get('user_id', 'unknown')
        logger.info(f"Processing face verification for user: {user_id}")

        # Decode images
        try:
            id_image = decode_base64_image(data['id_image'])
            selfie_image = decode_base64_image(data['selfie_image'])
        except ValueError as e:
            return jsonify({
                'success': False,
                'error': str(e)
            }), 400

        # Extract face encodings
        id_encoding, id_error = extract_face_encoding(id_image)
        if id_encoding is None:
            return jsonify({
                'success': False,
                'error': f'ID photo error: {id_error}',
                'stage': 'id_extraction'
            }), 400

        selfie_encoding, selfie_error = extract_face_encoding(selfie_image)
        if selfie_encoding is None:
            return jsonify({
                'success': False,
                'error': f'Selfie error: {selfie_error}',
                'stage': 'selfie_extraction'
            }), 400

        # Compare faces
        comparison_result = compare_faces(id_encoding, selfie_encoding)

        # Update metrics
        verification_metrics['total_verifications'] += 1
        if comparison_result['match']:
            verification_metrics['successful_matches'] += 1
        else:
            verification_metrics['failed_matches'] += 1

        # Prepare response
        response = {
            'success': True,
            'verification': {
                'match': comparison_result['match'],
                'confidence': comparison_result['confidence'],
                'distance': comparison_result['distance'],
                'threshold': comparison_result['threshold'],
                'timestamp': datetime.now().isoformat()
            },
            'message': 'Face verified successfully' if comparison_result['match'] else 'Faces do not match'
        }

        logger.info(f"Verification complete for user {user_id}: Match={comparison_result['match']}, Confidence={comparison_result['confidence']:.2f}%")

        return jsonify(response), 200

    except Exception as e:
        logger.error(f"Unexpected error in face verification: {str(e)}", exc_info=True)
        return jsonify({
            'success': False,
            'error': 'Internal server error during face verification',
            'details': str(e)
        }), 500


@app.route('/metrics', methods=['GET'])
def get_metrics():
    """
    Get verification metrics for accuracy evaluation
    Returns TPR, FPR, Precision, Recall, F1-Score, and Overall Accuracy
    """
    try:
        tp = verification_metrics['true_positives']
        fp = verification_metrics['false_positives']
        tn = verification_metrics['true_negatives']
        fn = verification_metrics['false_negatives']

        total = tp + fp + tn + fn

        # Calculate metrics
        metrics = {
            'total_verifications': verification_metrics['total_verifications'],
            'successful_matches': verification_metrics['successful_matches'],
            'failed_matches': verification_metrics['failed_matches'],
            'raw_counts': {
                'true_positives': tp,
                'false_positives': fp,
                'true_negatives': tn,
                'false_negatives': fn
            }
        }

        if total > 0:
            # True Positive Rate (Sensitivity/Recall)
            tpr = tp / (tp + fn) if (tp + fn) > 0 else 0

            # False Positive Rate
            fpr = fp / (fp + tn) if (fp + tn) > 0 else 0

            # Precision
            precision = tp / (tp + fp) if (tp + fp) > 0 else 0

            # Recall (same as TPR)
            recall = tpr

            # F1-Score
            f1_score = 2 * (precision * recall) / (precision + recall) if (precision + recall) > 0 else 0

            # Overall Accuracy
            accuracy = (tp + tn) / total

            metrics['calculated_metrics'] = {
                'tpr': float(tpr),
                'fpr': float(fpr),
                'precision': float(precision),
                'recall': float(recall),
                'f1_score': float(f1_score),
                'accuracy': float(accuracy)
            }

        return jsonify({
            'success': True,
            'metrics': metrics,
            'timestamp': datetime.now().isoformat()
        }), 200

    except Exception as e:
        logger.error(f"Error getting metrics: {str(e)}")
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


@app.route('/update-metrics', methods=['POST'])
def update_metrics():
    """
    Update verification metrics with ground truth
    Expects: { "verification_id": "...", "ground_truth": true/false }
    """
    try:
        data = request.json
        ground_truth = data.get('ground_truth')
        predicted_match = data.get('predicted_match')

        if ground_truth is None or predicted_match is None:
            return jsonify({
                'success': False,
                'error': 'Both ground_truth and predicted_match are required'
            }), 400

        # Update confusion matrix
        if ground_truth and predicted_match:
            verification_metrics['true_positives'] += 1
        elif not ground_truth and predicted_match:
            verification_metrics['false_positives'] += 1
        elif ground_truth and not predicted_match:
            verification_metrics['false_negatives'] += 1
        else:  # not ground_truth and not predicted_match
            verification_metrics['true_negatives'] += 1

        return jsonify({
            'success': True,
            'message': 'Metrics updated successfully'
        }), 200

    except Exception as e:
        logger.error(f"Error updating metrics: {str(e)}")
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


if __name__ == '__main__':
    # Create uploads directory if it doesn't exist
    os.makedirs('uploads', exist_ok=True)

    # Run Flask app
    port = int(os.environ.get('PORT', 5001))
    logger.info(f"Starting Face Recognition Service on port {port}")
    app.run(host='0.0.0.0', port=port, debug=True)
