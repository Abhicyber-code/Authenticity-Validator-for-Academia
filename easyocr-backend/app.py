#!/usr/bin/env python3
"""
EasyOCR Backend Service for Bramha Certificate Validator
Provides server-side OCR capabilities using EasyOCR library
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
import easyocr
import cv2
import numpy as np
import base64
import io
from PIL import Image
import re
import time
import os

app = Flask(__name__)
CORS(app)  # Enable CORS for frontend integration

# Initialize EasyOCR reader
print("Initializing EasyOCR reader...")
reader = easyocr.Reader(['en'], gpu=False)  # Set gpu=True if you have CUDA
print("EasyOCR reader initialized successfully!")

def preprocess_image(image):
    """
    Preprocess image for better OCR results
    """
    # Convert to grayscale
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    
    # Apply denoising
    denoised = cv2.fastNlMeansDenoising(gray)
    
    # Apply adaptive thresholding
    thresh = cv2.adaptiveThreshold(
        denoised, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY, 11, 2
    )
    
    # Apply morphological operations to clean up
    kernel = np.ones((1, 1), np.uint8)
    cleaned = cv2.morphologyEx(thresh, cv2.MORPH_CLOSE, kernel)
    
    return cleaned

def extract_certificate_info(text):
    """
    Extract structured information from certificate text
    """
    lines = text.split('\n')
    text_upper = text.upper()
    
    result = {
        'studentName': '',
        'certificateTitle': '',
        'institution': '',
        'studentId': '',
        'grade': '',
        'issueDate': '',
        'certificateNumber': '',
        'verificationCode': ''
    }
    
    # Extract student name
    name_patterns = [
        r'(?:CERTIFY THAT|AWARDED TO|PRESENTED TO|THIS IS TO CERTIFY THAT)\s+([A-Z\s]{2,50})',
        r'(?:MR\.|MS\.|MISS|MRS\.)\s+([A-Z\s]{2,30})',
        r'(?:NAME|STUDENT):\s*([A-Z\s]{2,30})'
    ]
    
    for pattern in name_patterns:
        match = re.search(pattern, text_upper)
        if match:
            result['studentName'] = match.group(1).strip()
            break
    
    # Extract degree/certificate title
    degree_patterns = [
        r'((?:BACHELOR|MASTER|DOCTOR|PhD|DIPLOMA|CERTIFICATE)\s+(?:OF\s+)?(?:SCIENCE|ARTS|ENGINEERING|BUSINESS|TECHNOLOGY|COMPUTER SCIENCE|INFORMATION TECHNOLOGY)(?:\s+IN\s+[A-Z\s]+)?)',
        r'(?:DEGREE OF)\s+([A-Z\s]+)',
        r'(?:AWARDED|CONFERRED)\s+(?:THE\s+)?([A-Z\s]*(?:BACHELOR|MASTER|DOCTOR)[A-Z\s]*)'
    ]
    
    for pattern in degree_patterns:
        match = re.search(pattern, text_upper)
        if match:
            result['certificateTitle'] = match.group(1).strip()
            break
    
    # Extract institution
    institution_patterns = [
        r'([A-Z\s]+(?:UNIVERSITY|COLLEGE|INSTITUTE|ACADEMY)[A-Z\s]*)',
        r'(?:^|\n)([A-Z\s]{5,50}(?:UNIVERSITY|COLLEGE))'
    ]
    
    for pattern in institution_patterns:
        match = re.search(pattern, text_upper)
        if match:
            result['institution'] = match.group(1).strip()
            break
    
    # Extract student ID
    id_patterns = [
        r'(?:STUDENT\s+(?:ID|NUMBER)|REGISTRATION\s+(?:NO|NUMBER)|ID\s+NO)[\s:]*([A-Z0-9\/-]+)',
        r'(?:REG\.?\s+NO\.?|ROLL\s+NO\.?)[\s:]*([A-Z0-9\/-]+)',
        r'\b([A-Z]{2,4}\d{4,8})\b'
    ]
    
    for pattern in id_patterns:
        match = re.search(pattern, text_upper)
        if match:
            result['studentId'] = match.group(1).strip()
            break
    
    # Extract grade
    grade_patterns = [
        r'(?:WITH|GRADE|CLASS)[\s:]*(?:FIRST|SECOND|THIRD|DISTINCTION|MERIT|PASS|[A-F][+-]?)',
        r'(?:GPA|CGPA)[\s:]*(\d+\.?\d*)',
        r'(?:PERCENTAGE|MARKS)[\s:]*(\d+\.?\d*%?)'
    ]
    
    for pattern in grade_patterns:
        match = re.search(pattern, text_upper)
        if match:
            result['grade'] = match.group(0).strip()
            break
    
    # Extract dates
    date_patterns = [
        r'(?:DATED|ISSUED|GIVEN)[\s:]*(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{4})',
        r'(?:DATED|ISSUED|GIVEN)[\s:]*(\d{1,2}(?:ST|ND|RD|TH)?\s+[A-Z]+\s+\d{4})',
        r'(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{4})'
    ]
    
    for pattern in date_patterns:
        match = re.search(pattern, text_upper)
        if match:
            result['issueDate'] = match.group(1).strip()
            break
    
    return result

@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'service': 'EasyOCR Backend',
        'version': '1.0.0',
        'timestamp': time.time()
    })

@app.route('/api/ocr/extract', methods=['POST'])
def extract_text():
    """
    Extract text from uploaded image using EasyOCR
    """
    try:
        if 'image' not in request.files:
            return jsonify({'error': 'No image file provided'}), 400
        
        file = request.files['image']
        if file.filename == '':
            return jsonify({'error': 'No file selected'}), 400
        
        # Read image
        image_bytes = file.read()
        nparr = np.frombuffer(image_bytes, np.uint8)
        image = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        
        if image is None:
            return jsonify({'error': 'Invalid image format'}), 400
        
        start_time = time.time()
        
        # Preprocess image
        preprocessed = preprocess_image(image)
        
        # Perform OCR with EasyOCR
        results = reader.readtext(preprocessed)
        
        # Extract text and confidence
        extracted_text = []
        total_confidence = 0
        
        for (bbox, text, confidence) in results:
            if confidence > 0.1:  # Filter out low confidence detections
                extracted_text.append(text)
                total_confidence += confidence
        
        # Calculate average confidence
        avg_confidence = (total_confidence / len(results)) * 100 if results else 0
        
        # Combine all text
        full_text = ' '.join(extracted_text)
        
        # Extract structured information
        certificate_info = extract_certificate_info(full_text)
        
        processing_time = time.time() - start_time
        
        response = {
            'success': True,
            'extractedText': extracted_text,
            'fullText': full_text,
            'confidence': avg_confidence,
            'certificateInfo': certificate_info,
            'processingTime': processing_time,
            'detectedWords': len(results),
            'method': 'EasyOCR',
            'imageProcessed': True
        }
        
        return jsonify(response)
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e),
            'method': 'EasyOCR'
        }), 500

@app.route('/api/ocr/batch', methods=['POST'])
def extract_batch():
    """
    Process multiple images in batch
    """
    try:
        files = request.files.getlist('images')
        if not files:
            return jsonify({'error': 'No image files provided'}), 400
        
        results = []
        
        for file in files:
            if file.filename == '':
                continue
                
            # Process each image
            image_bytes = file.read()
            nparr = np.frombuffer(image_bytes, np.uint8)
            image = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
            
            if image is None:
                results.append({
                    'filename': file.filename,
                    'success': False,
                    'error': 'Invalid image format'
                })
                continue
            
            # Preprocess and extract
            preprocessed = preprocess_image(image)
            ocr_results = reader.readtext(preprocessed)
            
            extracted_text = [text for (bbox, text, confidence) in ocr_results if confidence > 0.1]
            full_text = ' '.join(extracted_text)
            avg_confidence = sum(conf for (bbox, text, conf) in ocr_results) / len(ocr_results) * 100 if ocr_results else 0
            
            certificate_info = extract_certificate_info(full_text)
            
            results.append({
                'filename': file.filename,
                'success': True,
                'extractedText': extracted_text,
                'fullText': full_text,
                'confidence': avg_confidence,
                'certificateInfo': certificate_info
            })
        
        return jsonify({
            'success': True,
            'results': results,
            'totalProcessed': len(results)
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

if __name__ == '__main__':
    print("🚀 Starting EasyOCR Backend Service...")
    print("📋 Available endpoints:")
    print("   GET  /health              - Health check")
    print("   POST /api/ocr/extract     - Extract text from single image")
    print("   POST /api/ocr/batch       - Process multiple images")
    print("🔗 Frontend integration ready!")
    
    # Run the Flask app
    app.run(host='0.0.0.0', port=5000, debug=True)