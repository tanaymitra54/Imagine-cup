# Ngrok Setup Guide

This guide explains how to use ngrok to make your Smart Attendance backend accessible from any device on any network.

## Quick Start

### 1. Backend Setup

1. **Install dependencies** (if not already done):
   ```bash
   cd backend
   npm install
   ```

2. **Configure environment variables**:
   Create a `.env` file in the `backend` directory:
   ```env
   PORT=5001
   USE_NGROK=true
   NGROK_AUTH_TOKEN=your_token_here  # Optional but recommended
   ```

3. **Get Ngrok Auth Token** (Optional but recommended):
   - Visit https://dashboard.ngrok.com/get-started/your-authtoken
   - Sign up for a free account
   - Copy your auth token
   - Add it to `.env` as `NGROK_AUTH_TOKEN`
   - This gives you stable URLs that don't change on restart

4. **Start the backend**:
   ```bash
   npm start
   # or for development
   npm run dev
   ```

5. **Copy the ngrok URL**:
   When the server starts, you'll see output like:
   ```
   ✅ Ngrok tunnel established!
   🌐 Public URL: https://xxxxx.ngrok.io
   📱 Use this URL in your Android app and faculty dashboard
   ```

### 2. Android App Configuration

1. **Open the app** on your Android device

2. **Configure the API URL**:
   - On the login screen, **long-press** the login button
   - Enter your ngrok URL (e.g., `https://xxxxx.ngrok.io`)
   - Click "Save"
   - The app will now use this URL for all API requests

3. **Alternative: Get URL from server**:
   - Visit `https://your-ngrok-url.ngrok.io/api/ngrok-url` in a browser
   - Copy the `ngrokUrl` from the response
   - Paste it in the app settings

### 3. Faculty Dashboard Configuration

1. **Set environment variable**:
   Create a `.env.local` file in the `faculty-dashboard` directory:
   ```env
   NEXT_PUBLIC_BACKEND_URL=https://xxxxx.ngrok.io
   # or
   BACKEND_URL=https://xxxxx.ngrok.io
   ```

2. **Restart the Next.js server**:
   ```bash
   cd faculty-dashboard
   npm run dev
   ```

## Getting the Ngrok URL Programmatically

You can get the ngrok URL anytime by calling:
```bash
curl https://your-ngrok-url.ngrok.io/api/ngrok-url
```

Or visit it in a browser to see:
```json
{
  "success": true,
  "ngrokUrl": "https://xxxxx.ngrok.io",
  "apiUrl": "https://xxxxx.ngrok.io/api",
  "message": "Use this URL in your Android app and faculty dashboard"
}
```

## Troubleshooting

### Ngrok URL changes on restart
- **Solution**: Add `NGROK_AUTH_TOKEN` to your `.env` file
- This gives you a stable URL that persists across restarts

### Cannot connect from Android app
- **Check**: Make sure you entered the full ngrok URL (e.g., `https://xxxxx.ngrok.io`)
- **Check**: Don't include `/api` in the base URL - the app adds it automatically
- **Check**: Verify the backend is running and ngrok tunnel is active

### Faculty dashboard can't connect
- **Check**: Set `NEXT_PUBLIC_BACKEND_URL` in `.env.local`
- **Check**: Restart the Next.js dev server after changing the URL
- **Check**: The ngrok URL should not include `/api` (Next.js adds it)

### Ngrok free tier limitations
- Free tier has session time limits (2 hours)
- URLs change on restart (unless you use auth token)
- Consider upgrading for production use

## Security Notes

⚠️ **Important**: The free ngrok tier exposes your backend publicly. For production:
- Use ngrok's paid plans with custom domains
- Implement proper authentication
- Use HTTPS (ngrok provides this automatically)
- Consider using a VPN or private network solution for production

## Alternative: Local Network Access

If all devices are on the same network, you can skip ngrok:
- Find your computer's local IP: `ipconfig` (Windows) or `ifconfig` (Mac/Linux)
- Use `http://YOUR_IP:5001` in the Android app
- This only works on the same WiFi network
