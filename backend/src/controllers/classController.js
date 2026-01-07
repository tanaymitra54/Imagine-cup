const { collections } = require('../config/firebase');

/**
 * Get all classes
 */
async function getAllClasses(req, res) {
    try {
        const snapshot = await collections.classes.get();
        const classes = snapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data(),
        }));

        res.json({ success: true, classes });
    } catch (error) {
        console.error('Error getting classes:', error);
        res.status(500).json({ error: 'Failed to get classes' });
    }
}

/**
 * Get a single class by ID
 */
async function getClass(req, res) {
    try {
        const { classId } = req.params;
        const doc = await collections.classes.doc(classId).get();

        if (!doc.exists) {
            return res.status(404).json({ error: 'Class not found' });
        }

        res.json({ success: true, class: { id: doc.id, ...doc.data() } });
    } catch (error) {
        console.error('Error getting class:', error);
        res.status(500).json({ error: 'Failed to get class' });
    }
}

/**
 * Create a new class
 */
async function createClass(req, res) {
    try {
        const { name, facultyId, students = [] } = req.body;

        if (!name) {
            return res.status(400).json({ error: 'Name is required' });
        }

        const classData = {
            name,
            facultyId: facultyId || 'default',
            students,
            createdAt: new Date(),
        };

        const docRef = await collections.classes.add(classData);

        res.status(201).json({
            success: true,
            class: { id: docRef.id, ...classData },
        });
    } catch (error) {
        console.error('Error creating class:', error);
        res.status(500).json({ error: 'Failed to create class' });
    }
}

/**
 * Update a class
 */
async function updateClass(req, res) {
    try {
        const { classId } = req.params;
        const updates = req.body;

        await collections.classes.doc(classId).update(updates);

        res.json({ success: true, message: 'Class updated' });
    } catch (error) {
        console.error('Error updating class:', error);
        res.status(500).json({ error: 'Failed to update class' });
    }
}

/**
 * Add students to a class
 */
async function addStudentsToClass(req, res) {
    try {
        const { classId } = req.params;
        const { studentIds } = req.body;

        if (!Array.isArray(studentIds)) {
            return res.status(400).json({ error: 'studentIds must be an array' });
        }

        const classDoc = await collections.classes.doc(classId).get();
        if (!classDoc.exists) {
            return res.status(404).json({ error: 'Class not found' });
        }

        const currentStudents = classDoc.data().students || [];
        const newStudents = [...new Set([...currentStudents, ...studentIds])];

        await collections.classes.doc(classId).update({ students: newStudents });

        res.json({ success: true, students: newStudents });
    } catch (error) {
        console.error('Error adding students:', error);
        res.status(500).json({ error: 'Failed to add students' });
    }
}

module.exports = { getAllClasses, getClass, createClass, updateClass, addStudentsToClass };
