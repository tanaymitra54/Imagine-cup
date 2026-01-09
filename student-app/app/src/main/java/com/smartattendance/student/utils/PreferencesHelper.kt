package com.smartattendance.student.utils

import android.content.Context
import android.content.SharedPreferences

object PreferencesHelper {
    private const val PREFS_NAME = "smart_attendance_prefs"
    private const val KEY_BASE_URL = "base_url"
    
    // Default URLs - will try ngrok first, then fallback to local
    private const val DEFAULT_NGROK_URL = "https://your-ngrok-url.ngrok.io"
    private const val DEFAULT_LOCAL_URL = "http://10.0.2.2:5001" // Android emulator
    private const val DEFAULT_PHYSICAL_DEVICE_URL = "http://192.168.1.100:5001" // Replace with your computer's IP
    
    private fun getPrefs(context: Context): SharedPreferences {
        return context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    }
    
    /**
     * Get the base API URL from preferences
     * Falls back to default if not set
     */
    fun getBaseUrl(context: Context): String {
        val prefs = getPrefs(context)
        val savedUrl = prefs.getString(KEY_BASE_URL, null)
        
        return if (savedUrl.isNullOrBlank()) {
            // Return default based on environment
            DEFAULT_LOCAL_URL
        } else {
            savedUrl
        }
    }
    
    /**
     * Set the base API URL
     * Should be in format: https://xxxxx.ngrok.io or http://ip:port
     */
    fun setBaseUrl(context: Context, url: String) {
        val prefs = getPrefs(context)
        // Ensure URL doesn't end with /api or trailing slash
        val cleanUrl = url.trim().removeSuffix("/api").removeSuffix("/")
        prefs.edit().putString(KEY_BASE_URL, cleanUrl).apply()
    }
    
    /**
     * Get the full API endpoint URL
     */
    fun getApiUrl(context: Context): String {
        val baseUrl = getBaseUrl(context)
        return if (baseUrl.endsWith("/api")) {
            baseUrl
        } else {
            "$baseUrl/api"
        }
    }
    
    /**
     * Check if URL is set (not using default)
     */
    fun hasCustomUrl(context: Context): Boolean {
        val prefs = getPrefs(context)
        return prefs.contains(KEY_BASE_URL) && !prefs.getString(KEY_BASE_URL, null).isNullOrBlank()
    }
}
