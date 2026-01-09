const ngrok = require('ngrok');

let ngrokUrl = null;
let ngrokConnection = null;

/**
 * Start ngrok tunnel
 * @param {number} port - Port to tunnel
 * @returns {Promise<string>} Public ngrok URL
 */
async function startNgrok(port) {
    try {
        // Check if ngrok is already running
        if (ngrokConnection) {
            console.log('📡 Ngrok tunnel already active:', ngrokUrl);
            return ngrokUrl;
        }

        console.log(`🚇 Starting ngrok tunnel on port ${port}...`);
        
        // Start ngrok tunnel
        ngrokUrl = await ngrok.connect({
            addr: port,
            authtoken: process.env.NGROK_AUTH_TOKEN, // Optional: set in .env for stable URLs
        });

        ngrokConnection = ngrokUrl;
        console.log('✅ Ngrok tunnel established!');
        console.log(`🌐 Public URL: ${ngrokUrl}`);
        console.log(`📱 Use this URL in your Android app and faculty dashboard`);

        return ngrokUrl;
    } catch (error) {
        console.error('❌ Failed to start ngrok:', error.message);
        console.log('💡 Tip: You can run ngrok manually or set NGROK_AUTH_TOKEN in .env for stable URLs');
        throw error;
    }
}

/**
 * Stop ngrok tunnel
 */
async function stopNgrok() {
    try {
        if (ngrokConnection) {
            await ngrok.disconnect();
            await ngrok.kill();
            ngrokConnection = null;
            ngrokUrl = null;
            console.log('🛑 Ngrok tunnel stopped');
        }
    } catch (error) {
        console.error('Error stopping ngrok:', error);
    }
}

/**
 * Get current ngrok URL
 * @returns {string|null} Current ngrok URL or null
 */
function getNgrokUrl() {
    return ngrokUrl;
}

// Graceful shutdown
process.on('SIGINT', async () => {
    await stopNgrok();
    process.exit(0);
});

process.on('SIGTERM', async () => {
    await stopNgrok();
    process.exit(0);
});

module.exports = {
    startNgrok,
    stopNgrok,
    getNgrokUrl,
};
