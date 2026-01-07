const { createQRSession, deactivateSession, cleanupExpiredSessions } = require('../services/qrService');
const { collections } = require('../config/firebase');

/**
 * Start a new attendance session for a class
 */
async function startSession(req, res) {
    try {
        const { classId } = req.body;

        if (!classId) {
            return res.status(400).json({ error: 'Class ID is required' });
        }

        // Get class data
        const classDoc = await collections.classes.doc(classId).get();
        if (!classDoc.exists) {
            return res.status(404).json({ error: 'Class not found' });
        }

        const classData = classDoc.data();
        const session = await createQRSession(classId);

        res.json({
            success: true,
            session,
            className: classData.name,
        });
    } catch (error) {
        console.error('Error starting session:', error);
        res.status(500).json({ error: 'Failed to start session' });
    }
}

/**
 * Generate a new QR code for an existing session (refresh)
 */
async function refreshQRCode(req, res) {
    try {
        const { classId } = req.body;

        if (!classId) {
            return res.status(400).json({ error: 'Class ID is required' });
        }

        const classDoc = await collections.classes.doc(classId).get();
        if (!classDoc.exists) {
            return res.status(404).json({ error: 'Class not found' });
        }

        const classData = classDoc.data();
        const session = await createQRSession(classId);

        res.json({
            success: true,
            session,
        });
    } catch (error) {
        console.error('Error refreshing QR code:', error);
        res.status(500).json({ error: 'Failed to refresh QR code' });
    }
}

/**
 * Stop an attendance session
 */
async function stopSession(req, res) {
    try {
        const { sessionId } = req.body;

        if (!sessionId) {
            return res.status(400).json({ error: 'Session ID is required' });
        }

        await deactivateSession(sessionId);

        res.json({ success: true, message: 'Session stopped' });
    } catch (error) {
        console.error('Error stopping session:', error);
        res.status(500).json({ error: 'Failed to stop session' });
    }
}

/**
 * Cleanup expired sessions
 */
async function cleanup(req, res) {
    try {
        const count = await cleanupExpiredSessions();
        res.json({ success: true, cleanedUp: count });
    } catch (error) {
        console.error('Error cleaning up sessions:', error);
        res.status(500).json({ error: 'Failed to cleanup sessions' });
    }
}

/**
 * Get active session for a class - automatically creates new session if expired
 */
async function getSession(req, res) {
    try {
        const { classId } = req.params;

        // Get class data first (needed for creating new session)
        const classDoc = await collections.classes.doc(classId).get();
        if (!classDoc.exists) {
            return res.status(404).json({ error: 'Class not found' });
        }
        const classData = classDoc.data();

        // Try to find an active session
        const snapshot = await collections.sessions
            .where('classId', '==', classId)
            .where('isActive', '==', true)
            .limit(1)
            .get();

        let session;
        let shouldCreateNew = false;

        if (snapshot.empty) {
            // No active session found, create a new one
            shouldCreateNew = true;
        } else {
            session = snapshot.docs[0].data();
            const expiresAt = session.expiresAt.toDate ? session.expiresAt.toDate() : new Date(session.expiresAt);
            const now = new Date();
            
            // Check if session is expired or about to expire (within 2 seconds)
            if (now >= expiresAt || (expiresAt.getTime() - now.getTime()) < 2000) {
                // Deactivate old session
                await collections.sessions.doc(session.sessionId).update({ isActive: false });
                shouldCreateNew = true;
            }
        }

        // Create new session if needed
        if (shouldCreateNew) {
            const { createQRSession } = require('../services/qrService');
            const newSession = await createQRSession(classId);
            session = {
                sessionId: newSession.sessionId,
                qrToken: newSession.qrToken,
                classId: classId,
                expiresAt: new Date(newSession.expiresAt),
            };
        }
        
        // Format the response with the QR payload that matches what the Android app expects
        const expiresAt = session.expiresAt.toDate ? session.expiresAt.toDate() : new Date(session.expiresAt);
        
        // Create QR payload JSON string (same format as createQRSession)
        const qrPayload = JSON.stringify({
            token: session.qrToken,
            sessionId: session.sessionId,
            classId: session.classId,
            exp: expiresAt.getTime(),
        });

        res.json({
            token: qrPayload, // The QR payload JSON string
            sessionId: session.sessionId,
            qrToken: session.qrToken,
            expiresAt: expiresAt.toISOString(),
            classId: session.classId,
        });
    } catch (error) {
        console.error('Error getting session:', error);
        res.status(500).json({ error: 'Failed to get session' });
    }
}

module.exports = { startSession, refreshQRCode, stopSession, cleanup, getSession };
