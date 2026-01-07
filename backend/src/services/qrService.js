const { v4: uuidv4 } = require('uuid');
const QRCode = require('qrcode');
const { collections } = require('../config/firebase');

const QR_EXPIRY_SECONDS = parseInt(process.env.QR_EXPIRY_SECONDS) || 10;

/**
 * Generate a new QR code session for a class
 * @param {string} classId - The class ID
 * @returns {Object} Session data with QR code
 */
async function createQRSession(classId) {
    const sessionId = uuidv4();
    const qrToken = uuidv4();
    const createdAt = new Date();
    const expiresAt = new Date(createdAt.getTime() + QR_EXPIRY_SECONDS * 1000);

    // Create session in Firestore
    const sessionData = {
        sessionId,
        classId,
        qrToken,
        createdAt,
        expiresAt,
        isActive: true,
    };

    await collections.sessions.doc(sessionId).set(sessionData);

    // Generate QR code data URL
    const qrPayload = JSON.stringify({
        token: qrToken,
        sessionId,
        classId,
        exp: expiresAt.getTime(),
    });

    const qrCodeDataUrl = await QRCode.toDataURL(qrPayload, {
        width: 300,
        margin: 2,
        color: {
            dark: '#1a1a2e',
            light: '#ffffff',
        },
    });

    return {
        sessionId,
        qrToken,
        qrCodeDataUrl,
        expiresAt: expiresAt.toISOString(),
        expiresIn: QR_EXPIRY_SECONDS,
    };
}

/**
 * Validate a QR token
 * @param {string} qrToken - The QR token to validate
 * @param {string} sessionId - The session ID
 * @returns {Object} Validation result with session data
 */
async function validateQRToken(qrToken, sessionId) {
    const sessionDoc = await collections.sessions.doc(sessionId).get();

    if (!sessionDoc.exists) {
        return { valid: false, error: 'Session not found' };
    }

    const session = sessionDoc.data();

    if (session.qrToken !== qrToken) {
        return { valid: false, error: 'Invalid QR token' };
    }

    if (!session.isActive) {
        return { valid: false, error: 'Session is no longer active' };
    }

    const now = new Date();
    const expiresAt = session.expiresAt.toDate ? session.expiresAt.toDate() : new Date(session.expiresAt);

    if (now > expiresAt) {
        return { valid: false, error: 'QR code has expired' };
    }

    return {
        valid: true,
        session: {
            classId: session.classId,
            sessionId: session.sessionId,
        },
    };
}

/**
 * Deactivate a session
 * @param {string} sessionId - The session ID to deactivate
 */
async function deactivateSession(sessionId) {
    await collections.sessions.doc(sessionId).update({ isActive: false });
}

/**
 * Clean up expired sessions
 */
async function cleanupExpiredSessions() {
    const now = new Date();
    const expiredSessions = await collections.sessions
        .where('expiresAt', '<', now)
        .where('isActive', '==', true)
        .get();

    const batch = collections.sessions.firestore.batch();
    expiredSessions.docs.forEach((doc) => {
        batch.update(doc.ref, { isActive: false });
    });

    await batch.commit();
    return expiredSessions.size;
}

module.exports = {
    createQRSession,
    validateQRToken,
    deactivateSession,
    cleanupExpiredSessions,
};
