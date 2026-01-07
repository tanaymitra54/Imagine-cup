const { collections } = require('../config/firebase');
const { appendAttendanceToSheet } = require('../config/googleSheets');
const { validateQRToken } = require('./qrService');

const BYPASS_CHECKS = process.env.BYPASS_ATTENDANCE_CHECKS === 'true';

/**
 * Mark attendance for a student
 * @param {Object} data - Attendance data
 * @returns {Object} Result of attendance marking
 */
async function markAttendance(data) {
    try {
        const { qrToken, sessionId, studentId, deviceId } = data;
        console.log('markAttendance called with:', { qrToken: !!qrToken, sessionId, studentId, deviceId: !!deviceId });

        // Step 1: Validate QR token
        const qrValidation = await validateQRToken(qrToken, sessionId);
        if (!qrValidation.valid) {
            console.log('QR validation failed:', qrValidation.error);
            return { success: false, error: qrValidation.error };
        }

        const { classId } = qrValidation.session;
        console.log('QR validated, classId:', classId);

    // Step 2: Check for duplicate attendance (same student, class, date)
    const today = new Date().toISOString().split('T')[0];
    try {
        const duplicateCheck = await collections.attendance
            .where('studentId', '==', studentId)
            .where('classId', '==', classId)
            .where('date', '==', today)
            .limit(1)
            .get();

        if (!duplicateCheck.empty && !BYPASS_CHECKS) {
            return { success: false, error: 'Attendance already marked for today' };
        }
    } catch (error) {
        // If query fails due to missing index, log warning but continue
        if (error.code === 9 || error.message?.includes('index')) {
            console.warn('⚠️  Duplicate check query requires index. Skipping duplicate check. Create index:', error.details);
        } else {
            throw error; // Re-throw if it's a different error
        }
    }

    // Step 3: Validate device ID (check if device is bound to another student)
    // Simplified query to avoid composite index requirement
    try {
        const deviceCheck = await collections.attendance
            .where('deviceId', '==', deviceId)
            .where('date', '==', today)
            .limit(100) // Get more records to filter in memory
            .get();

        // Filter in memory to check if device was used by another student
        const usedByOtherStudent = deviceCheck.docs.some(doc => {
            const data = doc.data();
            return data.studentId !== studentId;
        });

        if (usedByOtherStudent && !BYPASS_CHECKS) {
            return { success: false, error: 'This device has already been used by another student today' };
        }
    } catch (error) {
        // If query fails due to missing index, log warning but continue
        if (error.code === 9 || error.message?.includes('index')) {
            console.warn('⚠️  Device check query requires index. Skipping device validation. Create index:', error.details);
        } else {
            throw error; // Re-throw if it's a different error
        }
    }

    // Step 4: Get student and class details
    console.log('Fetching student and class data...');
    const [studentDoc, classDoc] = await Promise.all([
        collections.students.doc(studentId).get(),
        collections.classes.doc(classId).get(),
    ]);

    const studentData = studentDoc.exists ? studentDoc.data() : { name: 'Unknown' };
    const classData = classDoc.exists ? classDoc.data() : { name: 'Unknown' };
    console.log('Student data:', studentData.name, 'Class data:', classData.name);

    // Step 5: Record attendance in Firestore
    const attendanceRecord = {
        studentId,
        studentName: studentData.name,
        classId,
        className: classData.name,
        sessionId,
        deviceId,
        timestamp: new Date(),
        date: today,
        verified: true,
    };

    console.log('Saving attendance record to Firestore...');
    const attendanceRef = await collections.attendance.add(attendanceRecord);
    console.log('Attendance saved with ID:', attendanceRef.id);

    // Step 6: Append to Google Sheets (non-blocking)
    appendAttendanceToSheet(attendanceRecord).catch(error => {
        console.error('Failed to append to Google Sheets:', error);
    });

    return {
        success: true,
        message: 'Attendance marked successfully',
        data: {
            attendanceId: attendanceRef.id,
            className: classData.name,
            timestamp: attendanceRecord.timestamp.toISOString(),
        },
    };
    } catch (error) {
        console.error('Error in markAttendance function:', error);
        console.error('Error stack:', error.stack);
        throw error; // Re-throw to be caught by controller
    }
}

/**
 * Get attendance records for a student
 * @param {string} studentId - Student ID
 * @returns {Array} Attendance records
 */
async function getStudentAttendance(studentId) {
    const snapshot = await collections.attendance
        .where('studentId', '==', studentId)
        .orderBy('timestamp', 'desc')
        .limit(50)
        .get();

    return snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
        timestamp: doc.data().timestamp?.toDate?.() || doc.data().timestamp,
    }));
}

/**
 * Get attendance records for a class on a specific date
 * @param {string} classId - Class ID
 * @param {string} date - Date string (YYYY-MM-DD)
 * @returns {Array} Attendance records
 */
async function getClassAttendance(classId, date) {
    try {
        const snapshot = await collections.attendance
            .where('classId', '==', classId)
            .where('date', '==', date)
            .get();

        return snapshot.docs
            .map((doc) => ({
                id: doc.id,
                ...doc.data(),
                timestamp: doc.data().timestamp?.toDate?.() || doc.data().timestamp,
            }))
            .sort((a, b) => {
                const timeA = new Date(a.timestamp).getTime();
                const timeB = new Date(b.timestamp).getTime();
                return timeA - timeB;
            });
    } catch (error) {
        console.error('Error in getClassAttendance:', error);
        throw error;
    }
}

module.exports = {
    markAttendance,
    getStudentAttendance,
    getClassAttendance,
};
