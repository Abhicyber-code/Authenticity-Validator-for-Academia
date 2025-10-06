@echo off
echo 🚀 Setting up EasyOCR Backend for Bramha Certificate Validator
echo.

REM Check if Python is installed
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Python is not installed or not in PATH
    echo Please install Python 3.8+ from https://python.org
    pause
    exit /b 1
)

echo ✅ Python found
echo.

REM Create virtual environment
echo 📦 Creating virtual environment...
python -m venv venv

REM Activate virtual environment
echo 🔧 Activating virtual environment...
call venv\Scripts\activate.bat

REM Upgrade pip
echo ⬆️ Upgrading pip...
python -m pip install --upgrade pip

REM Install requirements
echo 📥 Installing required packages...
echo This may take several minutes as it downloads EasyOCR models...
pip install -r requirements.txt

REM Check installation
echo.
echo ✅ Installation completed!
echo.
echo 🎯 To start the EasyOCR backend service:
echo 1. Run: start_backend.bat
echo    OR
echo 2. Manually:
echo    - call venv\Scripts\activate.bat
echo    - python app.py
echo.
echo 🌐 The service will be available at: http://localhost:5000
echo 🔗 Health check: http://localhost:5000/health
echo.
pause