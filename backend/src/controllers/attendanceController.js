const { markAttendance, getStudentAttendance, getClassAttendance } = require('../services/attendanceService');

/**
 * Mark attendance for a student
 */
async function mark(req, res) {
    try {
        console.log('Received attendance request:', JSON.stringify(req.body, null, 2));
        const { qrToken, sessionId, studentId, deviceId } = req.body;

        // Validate required fields
        if (!qrToken || !sessionId || !studentId || !deviceId) {
            console.log('Missing fields - qrToken:', !!qrToken, 'sessionId:', !!sessionId, 'studentId:', !!studentId, 'deviceId:', !!deviceId);
            return res.status(400).json({
                success: false,
                error: 'Missing required fields: qrToken, sessionId, studentId, deviceId',
            });
        }

        const result = await markAttendance({
            qrToken,
            sessionId,
            studentId,
            deviceId,
        });

        if (result.success) {
            res.json(result);
        } else {
            res.status(400).json(result);
        }
    } catch (error) {
        console.error('Error marking attendance:', error);
        console.error('Error stack:', error.stack);
        res.status(500).json({ 
            success: false, 
            error: 'Failed to mark attendance',
            details: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
}

/**
 * Get attendance history for a student
 */
async function getStudentHistory(req, res) {
    try {
        const { studentId } = req.params;

        if (!studentId) {
            return res.status(400).json({ error: 'Student ID is required' });
        }

        const records = await getStudentAttendance(studentId);
        res.json({ success: true, records });
    } catch (error) {
        console.error('Error getting student attendance:', error);
        res.status(500).json({ error: 'Failed to get attendance history' });
    }
}

/**
 * Get attendance for a class on a specific date
 */
async function getClassHistory(req, res) {
    try {
        const { classId } = req.params;
        const { date } = req.query;

        if (!classId) {
            return res.status(400).json({ error: 'Class ID is required' });
        }

        const targetDate = date || new Date().toISOString().split('T')[0];
        console.log(`Fetching attendance for class ${classId} on ${targetDate}`);
        
        const records = await getClassAttendance(classId, targetDate);
        console.log(`Found ${records.length} attendance records`);

        res.json({
            success: true,
            date: targetDate,
            count: records.length,
            records,
        });
    } catch (error) {
        console.error('Error getting class attendance:', error);
        res.status(500).json({ error: 'Failed to get class attendance' });
    }
}

module.exports = { mark, getStudentHistory, getClassHistory };
