@echo off
echo 🚀 Starting EasyOCR Backend Service for Bramha
echo.

REM Check if virtual environment exists
if not exist "venv\Scripts\activate.bat" (
    echo ❌ Virtual environment not found!
    echo Please run setup.bat first to install dependencies
    pause
    exit /b 1
)

REM Activate virtual environment
echo 🔧 Activating virtual environment...
call venv\Scripts\activate.bat

REM Check if app.py exists
if not exist "app.py" (
    echo ❌ app.py not found!
    echo Please ensure you're in the correct directory
    pause
    exit /b 1
)

echo 🔥 Starting EasyOCR Backend...
echo.
echo 📍 Service will be available at: http://localhost:5000
echo 🔍 Health check: http://localhost:5000/health
echo 📋 OCR endpoint: http://localhost:5000/api/ocr/extract
echo.
echo 💡 Make sure your frontend is pointing to http://localhost:5000
echo 🛑 Press Ctrl+C to stop the service
echo.

REM Start the Flask application
python app.py