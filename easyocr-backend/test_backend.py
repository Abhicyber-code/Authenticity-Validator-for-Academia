#!/usr/bin/env python3
"""
Test script for EasyOCR Backend Service
"""

import requests
import json
import time
import os

def test_health_check():
    """Test the health check endpoint"""
    print("🔍 Testing health check endpoint...")
    try:
        response = requests.get('http://localhost:5000/health', timeout=5)
        if response.status_code == 200:
            data = response.json()
            print(f"✅ Health check passed: {data['status']}")
            print(f"   Service: {data['service']}")
            print(f"   Version: {data['version']}")
            return True
        else:
            print(f"❌ Health check failed: {response.status_code}")
            return False
    except requests.exceptions.RequestException as e:
        print(f"❌ Cannot connect to service: {e}")
        print("   Make sure the backend is running on localhost:5000")
        return False

def test_ocr_with_sample():
    """Test OCR with a sample certificate (if available)"""
    print("\n📄 Testing OCR extraction...")
    
    # Look for sample images
    sample_files = []
    for ext in ['*.jpg', '*.jpeg', '*.png', '*.pdf']:
        import glob
        sample_files.extend(glob.glob(f"samples/{ext}"))
        sample_files.extend(glob.glob(f"test_images/{ext}"))
    
    if not sample_files:
        print("⚠️  No sample images found in samples/ or test_images/ directory")
        print("   Create a samples/ directory with certificate images to test OCR")
        return False
    
    sample_file = sample_files[0]
    print(f"   Using sample file: {sample_file}")
    
    try:
        with open(sample_file, 'rb') as f:
            files = {'image': f}
            response = requests.post('http://localhost:5000/api/ocr/extract', files=files, timeout=30)
        
        if response.status_code == 200:
            data = response.json()
            print("✅ OCR extraction successful!")
            print(f"   Confidence: {data['confidence']:.1f}%")
            print(f"   Processing time: {data['processingTime']:.2f}s")
            print(f"   Words detected: {data['detectedWords']}")
            
            if data['certificateInfo']:
                print("   Extracted certificate info:")
                info = data['certificateInfo']
                for key, value in info.items():
                    if value:
                        print(f"     {key}: {value}")
            
            print(f"   First few lines of text:")
            for i, line in enumerate(data['extractedText'][:3]):
                print(f"     {i+1}: {line}")
            
            return True
        else:
            print(f"❌ OCR extraction failed: {response.status_code}")
            print(f"   Response: {response.text}")
            return False
            
    except FileNotFoundError:
        print(f"❌ Sample file not found: {sample_file}")
        return False
    except requests.exceptions.RequestException as e:
        print(f"❌ Request failed: {e}")
        return False

def create_sample_certificate():
    """Create a simple text-based certificate for testing"""
    print("\n📝 Creating sample certificate for testing...")
    
    try:
        from PIL import Image, ImageDraw, ImageFont
        
        # Create a simple certificate image
        width, height = 800, 600
        image = Image.new('RGB', (width, height), 'white')
        draw = ImageDraw.Draw(image)
        
        # Try to use a better font, fallback to default
        try:
            font_large = ImageFont.truetype("arial.ttf", 36)
            font_medium = ImageFont.truetype("arial.ttf", 24)
            font_small = ImageFont.truetype("arial.ttf", 18)
        except:
            font_large = ImageFont.load_default()
            font_medium = ImageFont.load_default()
            font_small = ImageFont.load_default()
        
        # Draw certificate content
        y = 50
        draw.text((width//2, y), "UNIVERSITY OF TECHNOLOGY", font=font_large, fill='black', anchor='mt')
        y += 80
        draw.text((width//2, y), "CERTIFICATE OF COMPLETION", font=font_medium, fill='black', anchor='mt')
        y += 60
        draw.text((width//2, y), "This is to certify that", font=font_small, fill='black', anchor='mt')
        y += 40
        draw.text((width//2, y), "JOHN SMITH", font=font_large, fill='black', anchor='mt')
        y += 60
        draw.text((width//2, y), "has successfully completed the course", font=font_small, fill='black', anchor='mt')
        y += 40
        draw.text((width//2, y), "Bachelor of Science in Computer Science", font=font_medium, fill='black', anchor='mt')
        y += 60
        draw.text((width//2, y), "Student ID: CS2021001", font=font_small, fill='black', anchor='mt')
        y += 30
        draw.text((width//2, y), "Grade: First Class with Distinction", font=font_small, fill='black', anchor='mt')
        y += 30
        draw.text((width//2, y), "Dated: January 15, 2024", font=font_small, fill='black', anchor='mt')
        
        # Save the image
        os.makedirs('samples', exist_ok=True)
        image.save('samples/test_certificate.png')
        print("✅ Sample certificate created: samples/test_certificate.png")
        return True
        
    except ImportError:
        print("⚠️  PIL (Pillow) not available, cannot create sample certificate")
        print("   Install with: pip install Pillow")
        return False
    except Exception as e:
        print(f"❌ Failed to create sample certificate: {e}")
        return False

def main():
    """Run all tests"""
    print("🧪 EasyOCR Backend Test Suite")
    print("=" * 40)
    
    # Test health check
    if not test_health_check():
        print("\n❌ Backend service is not running or not accessible")
        print("   Please start the service with: start_backend.bat")
        return
    
    # Create sample if needed
    if not os.path.exists('samples') or not os.listdir('samples'):
        create_sample_certificate()
    
    # Test OCR
    if test_ocr_with_sample():
        print("\n✅ All tests passed! EasyOCR backend is working correctly.")
    else:
        print("\n⚠️  OCR test failed, but service is running.")
        print("   Try adding sample certificate images to the samples/ directory")
    
    print("\n🎯 Integration status:")
    print("   ✅ Backend service: Running")
    print("   ✅ Health endpoint: Working")
    print("   🔗 Ready for frontend integration")
    print("\n   Frontend will automatically use this backend for enhanced OCR")

if __name__ == '__main__':
    main()