const { collections } = require('../config/firebase');

/**
 * Get all students
 */
async function getAllStudents(req, res) {
    try {
        const snapshot = await collections.students.get();
        const students = snapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data(),
        }));

        res.json({ success: true, students });
    } catch (error) {
        console.error('Error getting students:', error);
        res.status(500).json({ error: 'Failed to get students' });
    }
}

/**
 * Get a single student by ID
 */
async function getStudent(req, res) {
    try {
        const { studentId } = req.params;
        const doc = await collections.students.doc(studentId).get();

        if (!doc.exists) {
            return res.status(404).json({ error: 'Student not found' });
        }

        res.json({ success: true, student: { id: doc.id, ...doc.data() } });
    } catch (error) {
        console.error('Error getting student:', error);
        res.status(500).json({ error: 'Failed to get student' });
    }
}

/**
 * Create or register a new student
 */
async function createStudent(req, res) {
    try {
        const { id, name, email, deviceId } = req.body;

        if (!name || !email) {
            return res.status(400).json({ error: 'Name and email are required' });
        }

        const studentData = {
            name,
            email,
            deviceId: deviceId || null,
            enrolledClasses: [],
            createdAt: new Date(),
        };

        // If ID provided, use it; otherwise auto-generate
        let docRef;
        if (id) {
            await collections.students.doc(id).set(studentData);
            docRef = { id };
        } else {
            docRef = await collections.students.add(studentData);
        }

        res.status(201).json({
            success: true,
            student: { id: docRef.id, ...studentData },
        });
    } catch (error) {
        console.error('Error creating student:', error);
        res.status(500).json({ error: 'Failed to create student' });
    }
}

/**
 * Update student details
 */
async function updateStudent(req, res) {
    try {
        const { studentId } = req.params;
        const updates = req.body;

        await collections.students.doc(studentId).update(updates);

        res.json({ success: true, message: 'Student updated' });
    } catch (error) {
        console.error('Error updating student:', error);
        res.status(500).json({ error: 'Failed to update student' });
    }
}

/**
 * Register device ID for a student
 */
async function registerDevice(req, res) {
    try {
        const { studentId } = req.params;
        const { deviceId } = req.body;

        if (!deviceId) {
            return res.status(400).json({ error: 'Device ID is required' });
        }

        // Check if device is already registered to another student
        const existingDevice = await collections.students
            .where('deviceId', '==', deviceId)
            .limit(1)
            .get();

        if (!existingDevice.empty && existingDevice.docs[0].id !== studentId) {
            return res.status(400).json({
                error: 'This device is already registered to another student',
            });
        }

        await collections.students.doc(studentId).update({ deviceId });

        res.json({ success: true, message: 'Device registered successfully' });
    } catch (error) {
        console.error('Error registering device:', error);
        res.status(500).json({ error: 'Failed to register device' });
    }
}

/**
 * Student login/authentication
 */
async function login(req, res) {
    try {
        const { email, deviceId } = req.body;

        if (!email) {
            return res.status(400).json({ error: 'Email is required' });
        }

        // Find student by email
        const snapshot = await collections.students
            .where('email', '==', email)
            .limit(1)
            .get();

        if (snapshot.empty) {
            return res.status(404).json({ error: 'Student not found' });
        }

        const studentDoc = snapshot.docs[0];
        const studentData = studentDoc.data();

        // Update device ID if provided
        if (deviceId && !studentData.deviceId) {
            await collections.students.doc(studentDoc.id).update({ deviceId });
        }

        res.json({
            success: true,
            student: {
                id: studentDoc.id,
                ...studentData,
                deviceId: deviceId || studentData.deviceId,
            },
        });
    } catch (error) {
        console.error('Error logging in:', error);
        res.status(500).json({ error: 'Failed to login' });
    }
}

module.exports = {
    getAllStudents,
    getStudent,
    createStudent,
    updateStudent,
    registerDevice,
    login,
};
