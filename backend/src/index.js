require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { startNgrok, getNgrokUrl } = require('./utils/ngrok');

// Try to initialize Firebase (but don't crash if it fails)
try {
  require('./config/firebase');
} catch (error) {
  console.warn('⚠️  Firebase initialization failed, but continuing...');
  console.warn('   Error:', error.message);
}

// Controllers
const sessionController = require('./controllers/sessionController');
const attendanceController = require('./controllers/attendanceController');
const analyticsController = require('./controllers/analyticsController');
const classController = require('./controllers/classController');
const studentController = require('./controllers/studentController');

// Initialize Google Sheets
const { initializeSheet } = require('./config/googleSheets');

const app = express();
const PORT = process.env.PORT || 5001;

// CORS configuration
const corsOptions = {
    origin: '*', // Allow all origins for development
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
};

// Middleware
app.use(cors(corsOptions));
app.use(express.json());

// Request logging
app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} [${req.method}] ${req.path}`);
    if (Object.keys(req.body).length > 0) {
        console.log('Body:', JSON.stringify(req.body, null, 2));
    }
    next();
});

// Health check
app.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Get ngrok URL endpoint (for easy configuration)
app.get('/api/ngrok-url', (req, res) => {
    const ngrokUrl = getNgrokUrl();
    if (ngrokUrl) {
        res.json({ 
            success: true, 
            ngrokUrl: ngrokUrl,
            apiUrl: `${ngrokUrl}/api`,
            message: 'Use this URL in your Android app and faculty dashboard'
        });
    } else {
        res.json({ 
            success: false, 
            message: 'Ngrok tunnel not active. Start the server with USE_NGROK=true to enable.',
            localUrl: `http://localhost:${PORT}`
        });
    }
});

// ============================================
// Session Routes (QR Code Management)
// ============================================
app.post('/api/session/start', sessionController.startSession);
app.get('/api/session/:classId/qr', sessionController.getSession);
app.post('/api/session/refresh', sessionController.refreshQRCode);
app.post('/api/session/stop', sessionController.stopSession);

// ============================================
// Attendance Routes
// ============================================
app.post('/api/attendance/mark', attendanceController.mark);
app.post('/api/session/cleanup', sessionController.cleanup);

// ============================================
// Attendance Routes
// ============================================
app.post('/api/attendance/mark', attendanceController.mark);
app.get('/api/attendance/student/:studentId', attendanceController.getStudentHistory);
app.get('/api/attendance/class/:classId', attendanceController.getClassHistory);

// ============================================
// Analytics Routes
// ============================================
app.get('/api/analytics/dashboard', analyticsController.getDashboard);
app.get('/api/analytics/class/:classId', analyticsController.getClassStatistics);
app.get('/api/analytics/class/:classId/trends', analyticsController.getTrends);
app.get('/api/analytics/flagged', analyticsController.getFlagged);

// ============================================
// Class Management Routes
// ============================================
app.get('/api/classes', classController.getAllClasses);
app.get('/api/classes/:classId', classController.getClass);
app.post('/api/classes', classController.createClass);
app.patch('/api/classes/:classId', classController.updateClass);
app.post('/api/classes/:classId/students', classController.addStudentsToClass);

// ============================================
// Student Routes
// ============================================
app.get('/api/students', studentController.getAllStudents);
app.get('/api/students/:studentId', studentController.getStudent);
app.post('/api/students', studentController.createStudent);
app.patch('/api/students/:studentId', studentController.updateStudent);
app.post('/api/students/:studentId/device', studentController.registerDevice);
app.post('/api/students/login', studentController.login);

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('Unhandled error:', err);
    res.status(500).json({ error: 'Internal server error' });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({ error: 'Not found' });
});

// Start server
const server = app.listen(PORT, '0.0.0.0', async () => {
    console.log(`🚀 Smart Attendance API running on http://0.0.0.0:${PORT}`);
    console.log(`📊 Environment: ${process.env.NODE_ENV || 'development'}`);

    // Initialize Google Sheets headers
    try {
        await initializeSheet();
    } catch (error) {
        console.log('⚠️  Google Sheets not configured - will skip sheet logging');
    }

    // Start ngrok if enabled
    if (process.env.USE_NGROK === 'true' || process.env.USE_NGROK === '1') {
        try {
            const ngrokUrl = await startNgrok(PORT);
            console.log(`\n📱 Configure your apps with this URL: ${ngrokUrl}/api`);
            console.log(`🔗 Get the URL anytime: GET /api/ngrok-url\n`);
        } catch (error) {
            console.log('⚠️  Ngrok failed to start, but server is running locally');
            console.log('   You can still access the API at http://localhost:' + PORT);
        }
    } else {
        console.log(`\n💡 To enable ngrok for cross-network access, set USE_NGROK=true in .env`);
        console.log(`   Then restart the server and use the ngrok URL in your apps\n`);
    }
});

// Handle server errors (e.g., port already in use)
server.on('error', (error) => {
    if (error.code === 'EADDRINUSE') {
        console.error(`❌ Port ${PORT} is already in use.`);
        console.error(`   Please stop the process using port ${PORT} or change the PORT in .env`);
        console.error(`   To find the process: lsof -ti:${PORT}`);
        process.exit(1);
    } else {
        console.error('❌ Server error:', error);
        process.exit(1);
    }
});

module.exports = app;
