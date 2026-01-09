const { google } = require('googleapis');
require('dotenv').config();

// Initialize Google Sheets API
const auth = new google.auth.GoogleAuth({
    credentials: {
        client_email: process.env.GOOGLE_SHEETS_CLIENT_EMAIL,
        private_key: process.env.GOOGLE_SHEETS_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    },
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
});

const sheets = google.sheets({ version: 'v4', auth });
const spreadsheetId = process.env.GOOGLE_SHEETS_SPREADSHEET_ID;

/**
 * Append attendance record to Google Sheets
 * @param {Object} record - Attendance record to append
 */
async function appendAttendanceToSheet(record) {
    try {
        const values = [[
            new Date().toISOString(),
            record.studentId,
            record.studentName,
            record.className,
            record.classId,
            record.deviceId,
            record.verified ? 'Verified' : 'Failed',
        ]];

        await sheets.spreadsheets.values.append({
            spreadsheetId,
            range: `'Attendance'!A2`,
            valueInputOption: 'USER_ENTERED',
            requestBody: { values },
        });

        console.log('Attendance appended to Google Sheets');
        return true;
    } catch (error) {
        console.error('Error appending to Google Sheets:', error.message);
        return false;
    }
}

/**
 * Initialize the spreadsheet with headers if empty
 */
async function initializeSheet() {
    try {
        const response = await sheets.spreadsheets.values.get({
            spreadsheetId,
            range: `'Attendance'!A1:G1`,
        });

        if (!response.data.values || response.data.values.length === 0) {
            const headers = [[
                'Timestamp',
                'Student ID',
                'Student Name',
                'Class Name',
                'Class ID',
                'Device ID',
                'Status',
            ]];

            await sheets.spreadsheets.values.update({
                spreadsheetId,
                range: `'Attendance'!A1:G1`,
                valueInputOption: 'USER_ENTERED',
                requestBody: { values: headers },
            });

            console.log('Google Sheets headers initialized');
        }
    } catch (error) {
        console.error('Error initializing Google Sheets:', error.message);
        // Don't throw - allow the app to continue even if Google Sheets fails
    }
}

module.exports = { appendAttendanceToSheet, initializeSheet };
