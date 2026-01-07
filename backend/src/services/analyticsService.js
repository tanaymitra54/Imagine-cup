const { collections } = require('../config/firebase');

const ATTENDANCE_THRESHOLD = 75;

/**
 * Calculate attendance statistics for a class
 * @param {string} classId - Class ID
 * @returns {Object} Class attendance statistics
 */
async function getClassStats(classId) {
    const classDoc = await collections.classes.doc(classId).get();
    if (!classDoc.exists) {
        return null;
    }

    const classData = classDoc.data();
    const enrolledStudents = classData.students || [];

    // Get all unique dates with attendance for this class
    const attendanceSnapshot = await collections.attendance
        .where('classId', '==', classId)
        .where('verified', '==', true)
        .get();

    const attendanceByDate = {};
    const studentAttendance = {};

    attendanceSnapshot.docs.forEach((doc) => {
        const data = doc.data();
        const date = data.date;
        const studentId = data.studentId;

        if (!attendanceByDate[date]) {
            attendanceByDate[date] = new Set();
        }
        attendanceByDate[date].add(studentId);

        if (!studentAttendance[studentId]) {
            studentAttendance[studentId] = 0;
        }
        studentAttendance[studentId]++;
    });

    const totalClasses = Object.keys(attendanceByDate).length;

    // Calculate per-student attendance percentage
    const studentStats = enrolledStudents.map((studentId) => {
        const attended = studentAttendance[studentId] || 0;
        const percentage = totalClasses > 0 ? (attended / totalClasses) * 100 : 0;
        return {
            studentId,
            attended,
            totalClasses,
            percentage: Math.round(percentage * 10) / 10,
            isBelowThreshold: percentage < ATTENDANCE_THRESHOLD,
        };
    });

    return {
        classId,
        className: classData.name,
        totalClasses,
        totalStudents: enrolledStudents.length,
        studentStats,
    };
}

/**
 * Get students below attendance threshold
 * @param {string} classId - Optional class ID filter
 * @returns {Array} Students below threshold
 */
async function getFlaggedStudents(classId = null) {
    let classesQuery = collections.classes;
    if (classId) {
        const classDoc = await collections.classes.doc(classId).get();
        if (classDoc.exists) {
            const stats = await getClassStats(classId);
            return stats.studentStats.filter((s) => s.isBelowThreshold);
        }
        return [];
    }

    const classesSnapshot = await classesQuery.get();
    const allFlaggedStudents = [];

    for (const classDoc of classesSnapshot.docs) {
        const stats = await getClassStats(classDoc.id);
        if (stats) {
            const flagged = stats.studentStats
                .filter((s) => s.isBelowThreshold)
                .map((s) => ({
                    ...s,
                    classId: classDoc.id,
                    className: stats.className,
                }));
            allFlaggedStudents.push(...flagged);
        }
    }

    return allFlaggedStudents;
}

/**
 * Get attendance trends over time
 * @param {string} classId - Class ID
 * @param {number} days - Number of days to look back
 * @returns {Array} Daily attendance data
 */
async function getAttendanceTrends(classId, days = 30) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    const startDateStr = startDate.toISOString().split('T')[0];

    const attendanceSnapshot = await collections.attendance
        .where('classId', '==', classId)
        .where('date', '>=', startDateStr)
        .where('verified', '==', true)
        .get();

    const classDoc = await collections.classes.doc(classId).get();
    const totalStudents = classDoc.exists ? (classDoc.data().students || []).length : 0;

    const dailyData = {};

    attendanceSnapshot.docs.forEach((doc) => {
        const date = doc.data().date;
        if (!dailyData[date]) {
            dailyData[date] = 0;
        }
        dailyData[date]++;
    });

    // Generate array sorted by date
    const trends = Object.entries(dailyData)
        .map(([date, count]) => ({
            date,
            present: count,
            absent: Math.max(0, totalStudents - count),
            percentage: totalStudents > 0 ? Math.round((count / totalStudents) * 100) : 0,
        }))
        .sort((a, b) => a.date.localeCompare(b.date));

    return trends;
}

/**
 * Get overall dashboard statistics
 * @returns {Object} Dashboard stats
 */
async function getDashboardStats() {
    const [classesSnapshot, studentsSnapshot, attendanceSnapshot] = await Promise.all([
        collections.classes.get(),
        collections.students.get(),
        collections.attendance.where('verified', '==', true).get(),
    ]);

    const today = new Date().toISOString().split('T')[0];
    const todayAttendance = attendanceSnapshot.docs.filter(
        (doc) => doc.data().date === today
    ).length;

    return {
        totalClasses: classesSnapshot.size,
        totalStudents: studentsSnapshot.size,
        totalAttendanceRecords: attendanceSnapshot.size,
        todayAttendance,
    };
}

module.exports = {
    getClassStats,
    getFlaggedStudents,
    getAttendanceTrends,
    getDashboardStats,
    ATTENDANCE_THRESHOLD,
};
