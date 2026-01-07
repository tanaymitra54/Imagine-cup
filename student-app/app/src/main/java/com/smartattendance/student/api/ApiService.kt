package com.smartattendance.student.api

import retrofit2.Retrofit
import retrofit2.converter.gson.GsonConverterFactory
import retrofit2.http.Body
import retrofit2.http.POST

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
    suspend fun markAttendance(@Body request: AttendanceRequest): AttendanceResponse
}

// Singleton API Client
object ApiClient {
    // REPLACE WITH YOUR INTERNAL IP
    private const val BASE_URL = "http://10.92.76.125:5001/api/"

    val service: ApiService by lazy {
        Retrofit.Builder()
            .baseUrl(BASE_URL)
            .addConverterFactory(GsonConverterFactory.create())
            .build()
            .create(ApiService::class.java)
    }
}
