package com.smartattendance.student.api

import android.content.Context
import retrofit2.Retrofit
import retrofit2.Response
import retrofit2.converter.gson.GsonConverterFactory
import retrofit2.http.Body
import retrofit2.http.POST
import com.smartattendance.student.utils.PreferencesHelper

// Data classes
data class AttendanceRequest(
    val qrToken: String,
    val sessionId: String,
    val studentId: String,
    val deviceId: String
)

data class AttendanceResponse(
    val success: Boolean,
    val message: String?,
    val error: String?,
    val data: AttendanceData?
)

data class AttendanceData(
    val attendanceId: String?,
    val className: String?,
    val timestamp: String?
)

// API Interface
interface ApiService {
    @POST("attendance/mark")
    suspend fun markAttendance(@Body request: AttendanceRequest): Response<AttendanceResponse>
}

// API Client with dynamic base URL
object ApiClient {
    private var retrofit: Retrofit? = null
    private var serviceInstance: ApiService? = null
    
    /**
     * Get or create the API service with the current base URL from preferences
     * @param context Application context to access SharedPreferences
     */
    fun getService(context: Context): ApiService {
        var baseUrl = PreferencesHelper.getApiUrl(context)
        
        // Retrofit requires base URL to end with a trailing slash
        if (!baseUrl.endsWith("/")) {
            baseUrl += "/"
        }
        
        // Recreate service if URL changed or not initialized
        val currentRetrofit = retrofit
        if (currentRetrofit == null || currentRetrofit.baseUrl().toString() != baseUrl) {
            retrofit = Retrofit.Builder()
                .baseUrl(baseUrl)
                .addConverterFactory(GsonConverterFactory.create())
                .build()
            serviceInstance = retrofit!!.create(ApiService::class.java)
        }
        
        return serviceInstance!!
    }
    
    /**
     * Reset the service (useful when URL is updated)
     */
    fun reset() {
        retrofit = null
        serviceInstance = null
    }
    
    /**
     * Get current base URL (for debugging)
     */
    fun getCurrentBaseUrl(context: Context): String {
        return PreferencesHelper.getApiUrl(context)
    }
}
