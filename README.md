# Smart Attendance System

A comprehensive, real-time attendance tracking system that uses QR codes for quick and secure attendance marking. The system consists of a backend API, a faculty web dashboard, and an Android mobile app for students.

## 📋 Table of Contents

- [Features](#features)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Configuration](#configuration)
- [Running the Project](#running-the-project)
- [Usage Guide](#usage-guide)
- [API Documentation](#api-documentation)
- [Ngrok Setup](#ngrok-setup)
- [Deployment](#deployment)
- [Troubleshooting](#troubleshooting)
- [Contributing](#contributing)
- [License](#license)

## ✨ Features

### Core Features
- **QR Code-Based Attendance**: Generate time-limited QR codes for attendance sessions
- **Real-Time Tracking**: View attendance as students mark it in real-time
- **Cross-Network Access**: Support for ngrok tunneling to access from any network
- **Device Validation**: Prevent duplicate attendance using device IDs
- **Analytics Dashboard**: Comprehensive analytics with charts and trends
- **Student History**: Track individual student attendance history
- **Class Management**: Create and manage multiple classes
- **Geofencing Support**: Optional location-based attendance validation

### Security Features
- **Time-Limited QR Codes**: QR codes expire after a configurable time (default: 10 seconds)
- **Session Management**: Active session tracking with automatic cleanup
- **Duplicate Prevention**: Prevents marking attendance twice on the same day
- **Device Binding**: Ensures one device per student per day

## 🏗️ Architecture

The system follows a three-tier architecture:

```
┌─────────────────┐
│  Android App    │  (Student Mobile App)
│  (Kotlin)       │
└────────┬────────┘
         │
         │ HTTP/HTTPS
         │
┌────────▼────────┐
│  Backend API    │  (Node.js/Express)
│  (REST API)     │
└────────┬────────┘
         │
         │
┌────────▼────────┐
│   Firebase      │  (Database)
│   Google Sheets │  (Optional Export)
└─────────────────┘
```

### Components

1. **Backend API** (`backend/`)
   - Express.js REST API
   - Firebase Firestore for data storage
   - QR code generation and validation
   - Attendance processing and analytics

2. **Faculty Dashboard** (`faculty-dashboard/`)
   - Next.js web application
   - Real-time QR code display
   - Analytics and reporting
   - Class and session management

3. **Android App** (`student-app/`)
   - Kotlin-based mobile application
   - QR code scanning using ML Kit
   - Configurable API endpoint
   - Offline error handling

## 🛠️ Tech Stack

### Backend
- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: Firebase Firestore
- **Authentication**: Firebase Admin SDK
- **QR Code Generation**: `qrcode` library
- **Tunneling**: ngrok (for cross-network access)
- **Additional**: Google Sheets API (optional)

### Faculty Dashboard
- **Framework**: Next.js 16.1.1
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Charts**: Recharts
- **QR Display**: qrcode.react

### Android App
- **Language**: Kotlin
- **Framework**: Android SDK
- **QR Scanning**: ML Kit Barcode Scanning
- **Networking**: Retrofit 2
- **JSON Parsing**: Gson
- **Storage**: SharedPreferences

## 📁 Project Structure

```
smart-attendance2/
├── backend/                 # Backend API server
│   ├── src/
│   │   ├── config/         # Configuration files
│   │   │   ├── firebase.js
│   │   │   └── googleSheets.js
│   │   ├── controllers/     # Route controllers
│   │   │   ├── attendanceController.js
│   │   │   ├── sessionController.js
│   │   │   ├── classController.js
│   │   │   ├── studentController.js
│   │   │   └── analyticsController.js
│   │   ├── services/        # Business logic
│   │   │   ├── attendanceService.js
│   │   │   ├── qrService.js
│   │   │   └── analyticsService.js
│   │   ├── utils/          # Utility functions
│   │   │   ├── ngrok.js
│   │   │   └── geofencing.js
│   │   └── index.js        # Entry point
│   └── package.json
│
├── faculty-dashboard/       # Next.js web dashboard
│   ├── src/
│   │   ├── app/            # Next.js app router
│   │   │   ├── page.tsx    # Home page
│   │   │   ├── analytics/  # Analytics page
│   │   │   └── session/    # Session management
│   │   ├── components/     # React components
│   │   │   └── QRCodeDisplay.tsx
│   │   └── lib/            # Utilities
│   │       └── api.ts      # API client
│   └── package.json
│
├── student-app/            # Android mobile app
│   ├── app/
│   │   └── src/
│   │       └── main/
│   │           ├── java/com/smartattendance/student/
│   │           │   ├── api/           # API client
│   │           │   ├── ui/            # Activities
│   │           │   └── utils/         # Utilities
│   │           └── res/               # Resources
│   └── build.gradle.kts
│
├── NGROK_SETUP.md         # Ngrok setup guide
├── package.json           # Root package.json
└── README.md             # This file
```

## 📦 Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** (v18 or higher)
- **npm** (v9 or higher)
- **Firebase Account** (for database)
- **Android Studio** (for Android app development)
- **Java JDK** (v11 or higher for Android)
- **Git** (for version control)

### Optional
- **ngrok Account** (for cross-network access)
- **Google Cloud Project** (for Google Sheets integration)

## 🚀 Installation

### 1. Clone the Repository

```bash
git clone https://github.com/tanaymitra54/Imagine-cup.git
cd Imagine-cup
```

### 2. Install Dependencies

#### Install All Dependencies (Recommended)

```bash
npm run install-all
```

#### Or Install Individually

```bash
# Root dependencies
npm install

# Backend dependencies
cd backend
npm install
cd ..

# Faculty dashboard dependencies
cd faculty-dashboard
npm install
cd ..
```

### 3. Firebase Setup

1. Create a Firebase project at [Firebase Console](https://console.firebase.google.com/)
2. Enable Firestore Database
3. Download service account key:
   - Go to Project Settings → Service Accounts
   - Click "Generate New Private Key"
   - Save the JSON file

4. Place the service account key in `backend/` directory
5. Update `backend/src/config/firebase.js` with your Firebase configuration

### 4. Environment Variables

#### Backend (`.env` in `backend/` directory)

```env
# Server Configuration
PORT=5001
NODE_ENV=development

# Firebase Configuration
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
FIREBASE_CLIENT_EMAIL=your-service-account@your-project.iam.gserviceaccount.com

# Ngrok Configuration (Optional)
USE_NGROK=false
NGROK_AUTH_TOKEN=your-ngrok-auth-token

# Google Sheets Configuration (Optional)
GOOGLE_SHEETS_ID=your-sheet-id
GOOGLE_SHEETS_CREDENTIALS=path/to/credentials.json

# Attendance Configuration
QR_EXPIRY_SECONDS=10
BYPASS_ATTENDANCE_CHECKS=false
```

#### Faculty Dashboard (`.env.local` in `faculty-dashboard/` directory)

```env
# Backend URL (use ngrok URL if using ngrok)
NEXT_PUBLIC_BACKEND_URL=http://localhost:5001
# Or for ngrok:
# NEXT_PUBLIC_BACKEND_URL=https://your-ngrok-url.ngrok.io
```

## ⚙️ Configuration

### Backend Configuration

1. **Firebase Setup**
   - Update `backend/src/config/firebase.js` with your Firebase credentials
   - Ensure Firestore is enabled in your Firebase project

2. **Port Configuration**
   - Default port is `5001`
   - Change in `.env` file or environment variable

3. **Ngrok Setup** (Optional)
   - See [NGROK_SETUP.md](./NGROK_SETUP.md) for detailed instructions
   - Set `USE_NGROK=true` in `.env` to enable automatic ngrok tunneling

### Android App Configuration

1. **API URL Configuration**
   - Open the app
   - Long-press the login button
   - Enter your backend URL:
     - For emulator: `http://10.0.2.2:5001`
     - For physical device (same network): `http://YOUR_COMPUTER_IP:5001`
     - For ngrok: `https://your-ngrok-url.ngrok.io`

2. **Build Configuration**
   - Open `student-app/` in Android Studio
   - Sync Gradle files
   - Build the APK or run on device/emulator

## 🏃 Running the Project

### Development Mode (All Services)

From the root directory:

```bash
npm run dev
```

This starts both the backend and faculty dashboard concurrently.

### Individual Services

#### Backend Only

```bash
cd backend
npm run dev    # Development with nodemon
# or
npm start      # Production mode
```

#### Faculty Dashboard Only

```bash
cd faculty-dashboard
npm run dev    # Development server (usually on port 3000)
# or
npm run build  # Build for production
npm start      # Production server
```

### Android App

1. Open `student-app/` in Android Studio
2. Connect an Android device or start an emulator
3. Click "Run" or press `Shift+F10`

### Access Points

- **Backend API**: http://localhost:5001
- **Faculty Dashboard**: http://localhost:3000 (or 3001 if 3000 is in use)
- **API Health Check**: http://localhost:5001/health
- **Ngrok URL** (if enabled): http://localhost:5001/api/ngrok-url

## 📖 Usage Guide

### For Faculty

1. **Access Dashboard**
   - Open http://localhost:3000 in your browser
   - You'll see the main dashboard with class list

2. **Create a Class**
   - Click "Create New Class" or use the API
   - Enter class name and details
   - Add students to the class

3. **Start Attendance Session**
   - Select a class
   - Click "Start Session"
   - A QR code will be generated and displayed
   - The QR code refreshes automatically every 10 seconds (configurable)

4. **View Attendance**
   - Attendance is displayed in real-time as students scan
   - View analytics and trends in the Analytics page
   - Export data to Google Sheets (if configured)

5. **Stop Session**
   - Click "Stop Session" when done
   - Session data is saved automatically

### For Students

1. **Open App**
   - Launch the Smart Attendance app on your Android device

2. **Configure API URL** (First time only)
   - Long-press the login button
   - Enter the backend URL (ngrok URL or local IP)
   - Tap "Save"

3. **Login**
   - Enter your Student ID
   - Tap "Login"

4. **Scan QR Code**
   - Point camera at the QR code displayed on the faculty dashboard
   - Wait for automatic scan and processing
   - You'll see a success message if attendance is marked

5. **View History** (Future feature)
   - View your attendance history in the app

## 📡 API Documentation

### Base URL
- Local: `http://localhost:5001/api`
- Ngrok: `https://your-ngrok-url.ngrok.io/api`

### Authentication
Currently, the API doesn't require authentication. For production, implement proper authentication.

### Endpoints

#### Session Management

**Start Session**
```http
POST /api/session/start
Content-Type: application/json

{
  "classId": "class-id-here"
}
```

**Get Session QR Code**
```http
GET /api/session/:classId/qr
```

**Refresh QR Code**
```http
POST /api/session/refresh
Content-Type: application/json

{
  "classId": "class-id-here"
}
```

**Stop Session**
```http
POST /api/session/stop
Content-Type: application/json

{
  "sessionId": "session-id-here"
}
```

#### Attendance

**Mark Attendance**
```http
POST /api/attendance/mark
Content-Type: application/json

{
  "qrToken": "qr-token-from-qr-code",
  "sessionId": "session-id-from-qr-code",
  "studentId": "student-id",
  "deviceId": "device-unique-id"
}
```

**Get Student Attendance History**
```http
GET /api/attendance/student/:studentId
```

**Get Class Attendance**
```http
GET /api/attendance/class/:classId?date=2026-01-09
```

#### Classes

**Get All Classes**
```http
GET /api/classes
```

**Get Class Details**
```http
GET /api/classes/:classId
```

**Create Class**
```http
POST /api/classes
Content-Type: application/json

{
  "name": "Class Name",
  "students": ["student-id-1", "student-id-2"]
}
```

#### Analytics

**Get Dashboard Stats**
```http
GET /api/analytics/dashboard
```

**Get Class Statistics**
```http
GET /api/analytics/class/:classId
```

**Get Attendance Trends**
```http
GET /api/analytics/class/:classId/trends?days=30
```

**Get Flagged Students**
```http
GET /api/analytics/flagged?classId=class-id
```

#### Utility

**Health Check**
```http
GET /health
```

**Get Ngrok URL**
```http
GET /api/ngrok-url
```

### Response Format

All API responses follow this format:

**Success:**
```json
{
  "success": true,
  "data": { ... },
  "message": "Optional message"
}
```

**Error:**
```json
{
  "success": false,
  "error": "Error message"
}
```

## 🌐 Ngrok Setup

For detailed ngrok setup instructions, see [NGROK_SETUP.md](./NGROK_SETUP.md).

### Quick Setup

1. **Get Ngrok Auth Token**
   - Sign up at https://dashboard.ngrok.com
   - Get your auth token from the dashboard

2. **Configure Backend**
   ```env
   USE_NGROK=true
   NGROK_AUTH_TOKEN=your-auth-token-here
   ```

3. **Restart Backend**
   - The backend will automatically start ngrok tunnel
   - Copy the ngrok URL from console output

4. **Update Apps**
   - Faculty Dashboard: Set `NEXT_PUBLIC_BACKEND_URL` to ngrok URL
   - Android App: Configure ngrok URL in app settings

## 🚢 Deployment

### Backend Deployment

#### Option 1: Heroku

```bash
cd backend
heroku create your-app-name
heroku config:set NODE_ENV=production
heroku config:set FIREBASE_PROJECT_ID=your-project-id
# ... set other environment variables
git push heroku main
```

#### Option 2: Railway

1. Connect your GitHub repository
2. Set environment variables in Railway dashboard
3. Deploy automatically on push

#### Option 3: AWS/DigitalOcean

- Use PM2 for process management
- Set up reverse proxy with Nginx
- Configure SSL certificates

### Faculty Dashboard Deployment

#### Vercel (Recommended)

```bash
cd faculty-dashboard
vercel
```

#### Netlify

```bash
cd faculty-dashboard
npm run build
# Deploy the .next folder
```

### Android App Deployment

1. **Build Release APK**
   ```bash
   cd student-app
   ./gradlew assembleRelease
   ```

2. **Sign the APK**
   - Create a keystore
   - Sign the APK with your keystore

3. **Distribute**
   - Upload to Google Play Store
   - Or distribute via direct download

## 🔧 Troubleshooting

### Common Issues

#### Port Already in Use

**Error**: `EADDRINUSE: address already in use`

**Solution**:
```bash
# Find process using the port
lsof -ti:5001

# Kill the process
kill -9 $(lsof -ti:5001)
```

#### Firebase Connection Issues

**Error**: Firebase initialization failed

**Solution**:
- Verify service account credentials
- Check Firebase project ID
- Ensure Firestore is enabled

#### Android App Can't Connect

**Error**: Failed to connect to server

**Solution**:
- Check API URL in app settings
- Verify backend is running
- For physical device, use ngrok or local network IP
- Check firewall settings

#### QR Code Not Scanning

**Error**: Invalid QR code or session not found

**Solution**:
- Ensure session is active
- QR codes expire after 10 seconds (default)
- Scan a fresh QR code
- Check backend logs for validation errors

#### Ngrok Not Starting

**Error**: Ngrok tunnel not active

**Solution**:
- Verify `USE_NGROK=true` in `.env`
- Check ngrok auth token
- Ensure port 5001 is accessible
- Check ngrok status: `curl http://localhost:4040/api/tunnels`

### Debug Mode

Enable detailed logging:

```env
NODE_ENV=development
```

Check backend logs for detailed request/response information.

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

### Development Guidelines

- Follow existing code style
- Add comments for complex logic
- Update documentation for new features
- Write tests for new functionality
- Ensure all tests pass before submitting PR

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 👥 Authors

- **Tanay Mitra** - [GitHub](https://github.com/tanaymitra54)

## 🙏 Acknowledgments

- Firebase for database services
- Next.js team for the amazing framework
- Android ML Kit for QR code scanning
- ngrok for tunneling solution
- All open-source contributors

## 📞 Support

For support, please open an issue in the GitHub repository or contact the maintainers.

## 🔮 Future Enhancements

- [ ] User authentication and authorization
- [ ] Push notifications for attendance reminders
- [ ] Offline mode support
- [ ] Biometric authentication
- [ ] Advanced analytics and reporting
- [ ] Multi-language support
- [ ] iOS app development
- [ ] Web-based student portal
- [ ] Email/SMS notifications
- [ ] Integration with learning management systems

---

**Made with ❤️ for Imagine Cup**
