const {
    getClassStats,
    getFlaggedStudents,
    getAttendanceTrends,
    getDashboardStats,
} = require('../services/analyticsService');

/**
 * Get dashboard overview statistics
 */
async function getDashboard(req, res) {
    try {
        const stats = await getDashboardStats();
        res.json({ success: true, stats });
    } catch (error) {
        console.error('Error getting dashboard stats:', error);
        res.status(500).json({ error: 'Failed to get dashboard statistics' });
    }
}

/**
 * Get statistics for a specific class
 */
async function getClassStatistics(req, res) {
    try {
        const { classId } = req.params;

        if (!classId) {
            return res.status(400).json({ error: 'Class ID is required' });
        }

        const stats = await getClassStats(classId);

        if (!stats) {
            return res.status(404).json({ error: 'Class not found' });
        }

        res.json({ success: true, stats });
    } catch (error) {
        console.error('Error getting class stats:', error);
        res.status(500).json({ error: 'Failed to get class statistics' });
    }
}

/**
 * Get students below attendance threshold
 */
async function getFlagged(req, res) {
    try {
        const { classId } = req.query;
        const flagged = await getFlaggedStudents(classId);

        res.json({
            success: true,
            threshold: 75,
            count: flagged.length,
            students: flagged,
        });
    } catch (error) {
        console.error('Error getting flagged students:', error);
        res.status(500).json({ error: 'Failed to get flagged students' });
    }
}

/**
 * Get attendance trends for a class
 */
async function getTrends(req, res) {
    try {
        const { classId } = req.params;
        const { days } = req.query;

        if (!classId) {
            return res.status(400).json({ error: 'Class ID is required' });
        }

        const trends = await getAttendanceTrends(classId, parseInt(days) || 30);

        res.json({ success: true, trends });
    } catch (error) {
        console.error('Error getting trends:', error);
        res.status(500).json({ error: 'Failed to get attendance trends' });
    }
}

module.exports = { getDashboard, getClassStatistics, getFlagged, getTrends };
