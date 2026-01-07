const admin = require('firebase-admin');
require('dotenv').config();

// Initialize Firebase Admin SDK
let firebaseInitialized = false;

try {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY;

  if (projectId && clientEmail && privateKey) {
    const firebaseConfig = {
      credential: admin.credential.cert({
        projectId: projectId,
        clientEmail: clientEmail,
        privateKey: privateKey.replace(/\\n/g, '\n'),
      }),
    };

    if (!admin.apps.length) {
      admin.initializeApp(firebaseConfig);
      firebaseInitialized = true;
      console.log('✅ Firebase initialized successfully');
    }
  } else {
    console.warn('⚠️  Firebase credentials not found in environment variables');
    console.warn('   Set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY');
  }
} catch (error) {
  console.error('❌ Firebase initialization failed:', error.message);
  console.error('   The server will start but Firebase features will not work');
}

const db = admin.firestore();

// Collection references
const collections = {
  classes: db.collection('classes'),
  students: db.collection('students'),
  sessions: db.collection('sessions'),
  attendance: db.collection('attendance'),
  faculty: db.collection('faculty'),
};

module.exports = { admin, db, collections };
