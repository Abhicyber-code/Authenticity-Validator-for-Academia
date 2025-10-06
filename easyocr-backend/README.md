# EasyOCR Backend Service for Bramha Certificate Validator

This backend service provides advanced OCR (Optical Character Recognition) capabilities using the EasyOCR library for the Bramha Academic Certificate Authenticity Validator.

## Features

- **Real OCR Processing**: Uses EasyOCR for accurate text extraction from certificate images
- **Image Preprocessing**: Applies denoising, thresholding, and morphological operations for better OCR results
- **Structured Data Extraction**: Automatically extracts student names, certificate titles, institution names, grades, dates, and IDs
- **Batch Processing**: Support for processing multiple images simultaneously
- **CORS Enabled**: Ready for frontend integration
- **Health Monitoring**: Built-in health check endpoint

## Installation

### Prerequisites
- Python 3.8 or higher
- pip (Python package installer)
- At least 2GB RAM (for EasyOCR models)

### Quick Setup (Windows)

1. Navigate to the easyocr-backend directory:
   ```cmd
   cd easyocr-backend
   ```

2. Run the setup script:
   ```cmd
   setup.bat
   ```

3. Start the service:
   ```cmd
   start_backend.bat
   ```

### Manual Setup

1. Create virtual environment:
   ```cmd
   python -m venv venv
   ```

2. Activate virtual environment:
   ```cmd
   # Windows
   venv\Scripts\activate.bat
   
   # Linux/Mac
   source venv/bin/activate
   ```

3. Install dependencies:
   ```cmd
   pip install -r requirements.txt
   ```

4. Start the service:
   ```cmd
   python app.py
   ```

## API Endpoints

### Health Check
```
GET /health
```
Returns service status and information.

### Single Image OCR
```
POST /api/ocr/extract
```
Extract text from a single certificate image.

**Request:**
- Method: POST
- Content-Type: multipart/form-data
- Body: Form data with 'image' field containing the image file

**Response:**
```json
{
  "success": true,
  "extractedText": ["line1", "line2", "..."],
  "fullText": "complete extracted text",
  "confidence": 85.6,
  "certificateInfo": {
    "studentName": "John Doe",
    "certificateTitle": "Bachelor of Science in Computer Science",
    "institution": "University of Technology",
    "studentId": "CS2021001",
    "grade": "First Class",
    "issueDate": "2024-01-15"
  },
  "processingTime": 2.34,
  "detectedWords": 45,
  "method": "EasyOCR"
}
```

### Batch Processing
```
POST /api/ocr/batch
```
Process multiple certificate images at once.

**Request:**
- Method: POST
- Content-Type: multipart/form-data
- Body: Form data with 'images' field containing multiple image files

## Usage with Frontend

The frontend automatically detects if the EasyOCR backend is running on `http://localhost:5000` and will use it for enhanced OCR processing. If the backend is not available, it falls back to Tesseract.js for client-side OCR.

To enable backend OCR:
1. Start the EasyOCR backend service
2. Ensure it's running on `http://localhost:5000`
3. The frontend will automatically use it for better OCR results

## Supported Image Formats

- **PDF**: Converted to image then processed
- **JPEG/JPG**: Direct processing
- **PNG**: Direct processing
- **TIFF**: Direct processing
- **BMP**: Direct processing

## Performance

- **First Run**: May take 30-60 seconds to download EasyOCR models
- **Subsequent Runs**: Typical processing time 2-5 seconds per image
- **Memory Usage**: ~1-2GB RAM during processing
- **Accuracy**: Generally higher than Tesseract.js for certificate documents

## Configuration

The service can be configured by modifying `app.py`:

- **GPU Support**: Change `gpu=False` to `gpu=True` if you have CUDA
- **Languages**: Modify the language list in `easyocr.Reader(['en'])` 
- **Port**: Change the port in `app.run(port=5000)`
- **Confidence Threshold**: Adjust the confidence filter in `extract_text()`

## Troubleshooting

### Common Issues

1. **"Python not found"**
   - Install Python from https://python.org
   - Add Python to your system PATH

2. **"Virtual environment activation failed"**
   - Run setup.bat first
   - Ensure you're in the correct directory

3. **"Memory error during OCR processing"**
   - Close other applications to free RAM
   - Process smaller images
   - Restart the service

4. **"EasyOCR model download failed"**
   - Check internet connection
   - Try running setup.bat again
   - Manually install: `pip install easyocr --upgrade`

5. **"CORS errors in browser"**
   - Ensure the backend is running on localhost:5000
   - Check browser console for specific error messages

### Performance Optimization

- **For better speed**: Use GPU if available (`gpu=True`)
- **For lower memory usage**: Process images one at a time
- **For better accuracy**: Ensure high-quality, well-lit certificate images

## Development

To modify the OCR processing:

1. Edit `extract_certificate_info()` for custom data extraction patterns
2. Modify `preprocess_image()` for different image preprocessing
3. Adjust confidence thresholds and filtering logic
4. Add new endpoints for specific certificate types

## License

Part of the Bramha Academic Certificate Authenticity Validator project.