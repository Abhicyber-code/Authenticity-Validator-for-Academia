npm install
cd backend && npm install
cd frontend && npm install
cd contracts && npm install
cd ocr-service && pip install -r requirements.txt"""
Bramha OCR Microservice
Academic Certificate OCR and Fraud Detection Service
"""

from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
import cv2
import numpy as np
import easyocr
import os
import json
import uuid
import logging
from datetime import datetime
from typing import Dict, List, Any, Tuple
import re
from PIL import Image
import io
import base64
import hashlib
from transformers import pipeline, AutoTokenizer, AutoModelForTokenClassification
import torch
import pickle
import warnings

# Suppress warnings
warnings.filterwarnings("ignore")

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = Flask(__name__)
CORS(app)

# Configuration
UPLOAD_FOLDER = 'uploads'
MODELS_FOLDER = 'models'
TEMP_FOLDER = 'temp'
MAX_FILE_SIZE = 16 * 1024 * 1024  # 16MB
ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'pdf'}

# Create directories
for folder in [UPLOAD_FOLDER, MODELS_FOLDER, TEMP_FOLDER]:
    os.makedirs(folder, exist_ok=True)

# Global models (loaded once at startup)
ocr_reader = None
ner_pipeline = None
fraud_detector = None


class CertificateOCR:
    """Main OCR processing class for academic certificates"""
    
    def __init__(self):
        self.reader = None
        self.load_models()
    
    def load_models(self):
        """Load OCR and ML models"""
        try:
            # Initialize EasyOCR with English and Hindi support
            self.reader = easyocr.Reader(['en', 'hi'], gpu=torch.cuda.is_available())
            logger.info("EasyOCR reader initialized successfully")
        except Exception as e:
            logger.error(f"Error loading OCR models: {e}")
            raise
    
    def preprocess_image(self, image_path: str) -> np.ndarray:
        """
        Preprocess image for better OCR results
        """
        try:
            # Read image
            img = cv2.imread(image_path)
            if img is None:
                raise ValueError("Could not load image")
            
            # Convert to grayscale
            gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
            
            # Enhance contrast using CLAHE
            clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
            enhanced = clahe.apply(gray)
            
            # Denoise
            denoised = cv2.fastNlMeansDenoising(enhanced)
            
            # Detect and correct skew
            coords = np.column_stack(np.where(denoised > 0))
            if len(coords) > 0:
                angle = cv2.minAreaRect(coords)[-1]
                if angle < -45:
                    angle = -(90 + angle)
                else:
                    angle = -angle
                
                if abs(angle) > 0.5:  # Only rotate if skew is significant
                    (h, w) = denoised.shape[:2]
                    center = (w // 2, h // 2)
                    M = cv2.getRotationMatrix2D(center, angle, 1.0)
                    denoised = cv2.warpAffine(denoised, M, (w, h), 
                                            flags=cv2.INTER_CUBIC, 
                                            borderMode=cv2.BORDER_REPLICATE)
            
            # Morphological operations to clean up text
            kernel = np.ones((1, 1), np.uint8)
            denoised = cv2.morphologyEx(denoised, cv2.MORPH_CLOSE, kernel)
            
            # Increase image size for better OCR
            scale_factor = 2
            height, width = denoised.shape
            new_width = int(width * scale_factor)
            new_height = int(height * scale_factor)
            upscaled = cv2.resize(denoised, (new_width, new_height), interpolation=cv2.INTER_CUBIC)
            
            return upscaled
            
        except Exception as e:
            logger.error(f"Error in image preprocessing: {e}")
            # Return original image if preprocessing fails
            return cv2.imread(image_path, cv2.IMREAD_GRAYSCALE)
    
    def extract_text(self, image_path: str) -> Dict[str, Any]:
        """
        Extract text from image using EasyOCR
        """
        try:
            # Preprocess image
            processed_img = self.preprocess_image(image_path)
            
            # Perform OCR
            results = self.reader.readtext(processed_img, detail=1, paragraph=True)
            
            # Process results
            extracted_data = {
                'text_blocks': [],
                'full_text': '',
                'confidence_score': 0.0,
                'total_blocks': len(results)
            }
            
            all_text = []
            total_confidence = 0.0
            
            for (bbox, text, confidence) in results:
                # Extract bounding box coordinates
                top_left = bbox[0]
                bottom_right = bbox[2]
                
                block_data = {
                    'text': text.strip(),
                    'confidence': float(confidence),
                    'bbox': {
                        'x1': int(top_left[0]),
                        'y1': int(top_left[1]),
                        'x2': int(bottom_right[0]),
                        'y2': int(bottom_right[1])
                    }
                }
                
                if confidence > 0.3:  # Filter low confidence text
                    extracted_data['text_blocks'].append(block_data)
                    all_text.append(text.strip())
                    total_confidence += confidence
            
            # Calculate average confidence
            if extracted_data['text_blocks']:
                extracted_data['confidence_score'] = total_confidence / len(extracted_data['text_blocks'])
                extracted_data['full_text'] = ' '.join(all_text)
            
            return extracted_data
            
        except Exception as e:
            logger.error(f"Error in text extraction: {e}")
            return {
                'text_blocks': [],
                'full_text': '',
                'confidence_score': 0.0,
                'total_blocks': 0,
                'error': str(e)
            }


class FraudDetector:
    """AI-powered fraud detection for academic certificates"""
    
    def __init__(self):
        self.ner_model = None
        self.load_models()
    
    def load_models(self):
        """Load NER and fraud detection models"""
        try:
            # Load pre-trained NER model for extracting entities
            model_name = "dbmdz/bert-large-cased-finetuned-conll03-english"
            self.ner_model = pipeline("ner", 
                                    model=model_name, 
                                    tokenizer=model_name,
                                    aggregation_strategy="simple")
            logger.info("NER model loaded successfully")
        except Exception as e:
            logger.error(f"Error loading fraud detection models: {e}")
    
    def extract_entities(self, text: str) -> Dict[str, List[str]]:
        """Extract named entities from text"""
        try:
            if not self.ner_model:
                return {'entities': [], 'error': 'NER model not loaded'}
            
            # Process text with NER model
            entities = self.ner_model(text)
            
            # Group entities by type
            entity_groups = {
                'PERSON': [],
                'ORG': [],
                'DATE': [],
                'LOC': [],
                'MISC': []
            }
            
            for entity in entities:
                entity_type = entity['entity_group']
                entity_text = entity['word']
                
                if entity_type in entity_groups:
                    if entity_text not in entity_groups[entity_type]:
                        entity_groups[entity_type].append(entity_text)
            
            return {
                'entities': entity_groups,
                'raw_entities': entities
            }
            
        except Exception as e:
            logger.error(f"Error in entity extraction: {e}")
            return {'entities': {}, 'error': str(e)}
    
    def detect_anomalies(self, text: str, entities: Dict) -> Dict[str, Any]:
        """Detect potential fraud indicators in certificate text"""
        try:
            anomalies = []
            risk_score = 0.0
            
            # Check for common fraud patterns
            fraud_patterns = [
                (r'xerox|photocopy|duplicate', 'Potential duplicate/photocopy reference'),
                (r'fake|forged|counterfeit', 'Explicit fraud terminology'),
                (r'\d{4}[-/]\d{4}[-/]\d{4}', 'Suspicious date format'),
                (r'[A-Z]{10,}', 'Suspicious all-caps text'),
                (r'\d{10,}', 'Suspicious long number sequences'),
            ]
            
            text_lower = text.lower()
            
            for pattern, description in fraud_patterns:
                if re.search(pattern, text_lower):
                    anomalies.append({
                        'type': 'pattern_match',
                        'description': description,
                        'severity': 'high' if 'fake' in pattern else 'medium'
                    })
                    risk_score += 0.3 if 'fake' in pattern else 0.1
            
            # Check entity consistency
            if 'entities' in entities:
                entity_data = entities['entities']
                
                # Check for missing critical entities
                if not entity_data.get('PERSON'):
                    anomalies.append({
                        'type': 'missing_entity',
                        'description': 'No person names detected',
                        'severity': 'medium'
                    })
                    risk_score += 0.2
                
                if not entity_data.get('ORG'):
                    anomalies.append({
                        'type': 'missing_entity',
                        'description': 'No organization/institution detected',
                        'severity': 'high'
                    })
                    risk_score += 0.3
                
                # Check for excessive entities (possible OCR errors)
                total_entities = sum(len(entities) for entities in entity_data.values())
                if total_entities > 20:
                    anomalies.append({
                        'type': 'excessive_entities',
                        'description': 'Too many entities detected (possible OCR errors)',
                        'severity': 'low'
                    })
                    risk_score += 0.1
            
            # Normalize risk score
            risk_score = min(risk_score, 1.0)
            
            # Determine overall risk level
            if risk_score >= 0.7:
                risk_level = 'high'
            elif risk_score >= 0.4:
                risk_level = 'medium'
            else:
                risk_level = 'low'
            
            return {
                'anomalies': anomalies,
                'risk_score': risk_score,
                'risk_level': risk_level,
                'total_anomalies': len(anomalies)
            }
            
        except Exception as e:
            logger.error(f"Error in anomaly detection: {e}")
            return {
                'anomalies': [],
                'risk_score': 0.0,
                'risk_level': 'unknown',
                'error': str(e)
            }


# Initialize global instances
ocr_processor = CertificateOCR()
fraud_detector = FraudDetector()


def allowed_file(filename):
    """Check if file extension is allowed"""
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS


@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'timestamp': datetime.now().isoformat(),
        'service': 'bramha-ocr',
        'version': '1.0.0'
    })


@app.route('/extract', methods=['POST'])
def extract_text_from_image():
    """Extract text from uploaded image"""
    try:
        # Check if file is present
        if 'file' not in request.files:
            return jsonify({'error': 'No file provided'}), 400
        
        file = request.files['file']
        if file.filename == '':
            return jsonify({'error': 'No file selected'}), 400
        
        # Validate file
        if not allowed_file(file.filename):
            return jsonify({'error': 'Invalid file type'}), 400
        
        # Save uploaded file
        file_id = str(uuid.uuid4())
        filename = f"{file_id}_{file.filename}"
        file_path = os.path.join(UPLOAD_FOLDER, filename)
        file.save(file_path)
        
        try:
            # Extract text
            ocr_results = ocr_processor.extract_text(file_path)
            
            # Extract entities
            entities = fraud_detector.extract_entities(ocr_results['full_text'])
            
            # Detect anomalies
            anomalies = fraud_detector.detect_anomalies(ocr_results['full_text'], entities)
            
            # Prepare response
            response = {
                'file_id': file_id,
                'filename': file.filename,
                'timestamp': datetime.now().isoformat(),
                'ocr_results': ocr_results,
                'entities': entities,
                'fraud_analysis': anomalies,
                'processing_info': {
                    'total_text_blocks': ocr_results.get('total_blocks', 0),
                    'average_confidence': ocr_results.get('confidence_score', 0.0),
                    'text_length': len(ocr_results.get('full_text', '')),
                    'risk_assessment': {
                        'score': anomalies.get('risk_score', 0.0),
                        'level': anomalies.get('risk_level', 'unknown'),
                        'anomalies_found': anomalies.get('total_anomalies', 0)
                    }
                }
            }
            
            return jsonify(response)
            
        finally:
            # Clean up uploaded file
            try:
                os.remove(file_path)
            except:
                pass
    
    except Exception as e:
        logger.error(f"Error in text extraction endpoint: {e}")
        return jsonify({
            'error': 'Internal server error',
            'message': str(e)
        }), 500


@app.route('/verify-anomaly', methods=['POST'])
def verify_anomaly():
    """Analyze text for fraud indicators"""
    try:
        data = request.get_json()
        
        if not data or 'text' not in data:
            return jsonify({'error': 'No text provided'}), 400
        
        text = data['text']
        
        # Extract entities
        entities = fraud_detector.extract_entities(text)
        
        # Detect anomalies
        anomalies = fraud_detector.detect_anomalies(text, entities)
        
        response = {
            'timestamp': datetime.now().isoformat(),
            'input_text_length': len(text),
            'entities': entities,
            'fraud_analysis': anomalies,
            'recommendations': []
        }
        
        # Add recommendations based on risk level
        risk_level = anomalies.get('risk_level', 'unknown')
        if risk_level == 'high':
            response['recommendations'] = [
                'Manual verification strongly recommended',
                'Cross-check with institution records',
                'Verify with issuing authority'
            ]
        elif risk_level == 'medium':
            response['recommendations'] = [
                'Additional verification recommended',
                'Check for supporting documents'
            ]
        else:
            response['recommendations'] = [
                'Document appears legitimate',
                'Standard verification procedures apply'
            ]
        
        return jsonify(response)
        
    except Exception as e:
        logger.error(f"Error in anomaly verification endpoint: {e}")
        return jsonify({
            'error': 'Internal server error',
            'message': str(e)
        }), 500


@app.route('/batch-process', methods=['POST'])
def batch_process():
    """Process multiple files in batch"""
    try:
        # Check if files are present
        if 'files' not in request.files:
            return jsonify({'error': 'No files provided'}), 400
        
        files = request.files.getlist('files')
        if not files or len(files) == 0:
            return jsonify({'error': 'No files selected'}), 400
        
        # Limit batch size
        if len(files) > 10:
            return jsonify({'error': 'Maximum 10 files allowed per batch'}), 400
        
        results = []
        
        for file in files:
            if file and allowed_file(file.filename):
                try:
                    # Save file
                    file_id = str(uuid.uuid4())
                    filename = f"{file_id}_{file.filename}"
                    file_path = os.path.join(UPLOAD_FOLDER, filename)
                    file.save(file_path)
                    
                    try:
                        # Process file
                        ocr_results = ocr_processor.extract_text(file_path)
                        entities = fraud_detector.extract_entities(ocr_results['full_text'])
                        anomalies = fraud_detector.detect_anomalies(ocr_results['full_text'], entities)
                        
                        results.append({
                            'file_id': file_id,
                            'filename': file.filename,
                            'status': 'success',
                            'ocr_results': ocr_results,
                            'entities': entities,
                            'fraud_analysis': anomalies
                        })
                        
                    finally:
                        # Clean up
                        try:
                            os.remove(file_path)
                        except:
                            pass
                            
                except Exception as e:
                    results.append({
                        'filename': file.filename,
                        'status': 'error',
                        'error': str(e)
                    })
            else:
                results.append({
                    'filename': file.filename if file else 'unknown',
                    'status': 'error',
                    'error': 'Invalid file type or empty file'
                })
        
        return jsonify({
            'timestamp': datetime.now().isoformat(),
            'total_files': len(files),
            'processed_files': len([r for r in results if r['status'] == 'success']),
            'results': results
        })
        
    except Exception as e:
        logger.error(f"Error in batch processing endpoint: {e}")
        return jsonify({
            'error': 'Internal server error',
            'message': str(e)
        }), 500


@app.route('/models/info', methods=['GET'])
def models_info():
    """Get information about loaded models"""
    return jsonify({
        'timestamp': datetime.now().isoformat(),
        'models': {
            'ocr': {
                'engine': 'EasyOCR',
                'languages': ['en', 'hi'],
                'status': 'loaded' if ocr_processor.reader else 'not_loaded'
            },
            'ner': {
                'engine': 'HuggingFace Transformers',
                'model': 'dbmdz/bert-large-cased-finetuned-conll03-english',
                'status': 'loaded' if fraud_detector.ner_model else 'not_loaded'
            },
            'fraud_detector': {
                'engine': 'Rule-based + ML',
                'status': 'active'
            }
        },
        'system_info': {
            'gpu_available': torch.cuda.is_available(),
            'gpu_count': torch.cuda.device_count() if torch.cuda.is_available() else 0
        }
    })


if __name__ == '__main__':
    # Ensure models are loaded at startup
    logger.info("Starting Bramha OCR Microservice...")
    logger.info("Loading models...")
    
    try:
        # Test model loading
        test_text = "Test text for model validation"
        if fraud_detector.ner_model:
            fraud_detector.extract_entities(test_text)
            logger.info("All models loaded successfully")
        else:
            logger.warning("Some models failed to load")
    except Exception as e:
        logger.error(f"Error during model validation: {e}")
    
    # Start Flask app
    app.run(
        host='0.0.0.0',
        port=int(os.environ.get('PORT', 5000)),
        debug=os.environ.get('FLASK_ENV') == 'development'
    )