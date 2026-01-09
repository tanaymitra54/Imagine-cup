package com.smartattendance.student.ui

import android.annotation.SuppressLint
import android.os.Bundle
import android.util.Log
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.camera.core.CameraSelector
import androidx.camera.core.ImageAnalysis
import androidx.camera.core.ImageProxy
import androidx.camera.core.Preview
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.core.content.ContextCompat
import androidx.lifecycle.lifecycleScope
import com.google.mlkit.vision.barcode.BarcodeScanning
import com.google.mlkit.vision.common.InputImage
import com.smartattendance.student.api.ApiClient
import com.smartattendance.student.api.AttendanceRequest
import com.smartattendance.student.databinding.ActivityScanBinding
import com.smartattendance.student.utils.DeviceUtils
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONObject
import retrofit2.HttpException
import java.util.concurrent.Executors

class ScanActivity : AppCompatActivity() {

    private lateinit var binding: ActivityScanBinding
    private val cameraExecutor = Executors.newSingleThreadExecutor()
    private var isProcessing = false
    private lateinit var studentId: String

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivityScanBinding.inflate(layoutInflater)
        setContentView(binding.root)

        studentId = intent.getStringExtra("STUDENT_ID") ?: ""
        if (studentId.isEmpty()) finish()

        startCamera()
    }

    private fun startCamera() {
        val cameraProviderFuture = ProcessCameraProvider.getInstance(this)

        cameraProviderFuture.addListener({
            val cameraProvider = cameraProviderFuture.get()

            val preview = Preview.Builder().build().also {
                it.setSurfaceProvider(binding.viewFinder.surfaceProvider)
            }

            val imageAnalyzer = ImageAnalysis.Builder()
                .setBackpressureStrategy(ImageAnalysis.STRATEGY_KEEP_ONLY_LATEST)
                .build()
                .also {
                    it.setAnalyzer(cameraExecutor) { imageProxy ->
                        processImageProxy(imageProxy)
                    }
                }

            try {
                cameraProvider.unbindAll()
                cameraProvider.bindToLifecycle(
                    this, CameraSelector.DEFAULT_BACK_CAMERA, preview, imageAnalyzer
                )
            } catch (exc: Exception) {
                Log.e(TAG, "Use case binding failed", exc)
            }

        }, ContextCompat.getMainExecutor(this))
    }

    private fun processImageProxy(imageProxy: ImageProxy) {
        if (isProcessing) {
            imageProxy.close()
            return
        }

        val mediaImage = imageProxy.image
        if (mediaImage != null) {
            val image = InputImage.fromMediaImage(mediaImage, imageProxy.imageInfo.rotationDegrees)
            val scanner = BarcodeScanning.getClient()

            scanner.process(image)
                .addOnSuccessListener { barcodes ->
                    for (barcode in barcodes) {
                        barcode.rawValue?.let { qrContent ->
                            if (!isProcessing) {
                                isProcessing = true
                                runOnUiThread { binding.tvStatus.text = "Processing..." }
                                handleQrCode(qrContent)
                            }
                        }
                    }
                }
                .addOnCompleteListener {
                    imageProxy.close()
                }
        } else {
            imageProxy.close()
        }
    }

    private fun handleQrCode(qrContent: String) {
        try {
            val json = JSONObject(qrContent)
            val token = json.getString("token")
            val sessionId = json.getString("sessionId")
            markAttendance(token, sessionId)
        } catch (e: Exception) {
            Log.e(TAG, "Invalid QR", e)
            showError("Invalid QR Code")
            isProcessing = false // Resume scanning
        }
    }

    private fun markAttendance(token: String, sessionId: String) {
        lifecycleScope.launch(Dispatchers.IO) {
            try {
                val deviceId = DeviceUtils.getDeviceId(applicationContext)
                val request = AttendanceRequest(token, sessionId, studentId, deviceId)

                val response = ApiClient.getService(applicationContext).markAttendance(request)
                val responseBody = response.body()

                withContext(Dispatchers.Main) {
                    if (response.isSuccessful && responseBody?.success == true) {
                        val info = buildString {
                            append("Attendance Marked!")
                            responseBody.data?.className?.let { append("\nClass: $it") }
                            responseBody.data?.timestamp?.let { append("\nTime: $it") }
                        }
                        showSuccess(info)
                    } else {
                        showError(responseBody?.error ?: "Failed to mark attendance: ${response.code()}")
                    }
                }
            } catch (e: HttpException) {
                Log.e(TAG, "HTTP Error marking attendance", e)
                Log.e(TAG, "HTTP Code: ${e.code()}")
                Log.e(TAG, "HTTP Message: ${e.message()}")
                
                // Try to get error response body
                var errorBody = "Unknown error"
                try {
                    val errorResponse = e.response()?.errorBody()?.string()
                    Log.e(TAG, "Error response body: $errorResponse")
                    if (errorResponse != null) {
                        try {
                            val errorJson = JSONObject(errorResponse)
                            errorBody = errorJson.optString("error", errorJson.optString("message", errorResponse))
                        } catch (jsonEx: Exception) {
                            // If not JSON, use the raw response
                            errorBody = errorResponse
                        }
                    }
                } catch (ex: Exception) {
                    Log.e(TAG, "Failed to parse error response", ex)
                    errorBody = "Failed to parse error: ${ex.message}"
                }
                
                withContext(Dispatchers.Main) {
                    val errorMessage = when (e.code()) {
                        400 -> {
                            when {
                                errorBody.contains("Missing required fields") -> {
                                    "Missing Information:\n$errorBody\n\nPlease make sure:\n- Student ID is entered\n- QR code is scanned correctly"
                                }
                                errorBody.contains("Session not found") -> {
                                    "QR Code Error:\n$errorBody\n\nPlease:\n- Scan a fresh QR code\n- Make sure the session is active"
                                }
                                errorBody.contains("expired") -> {
                                    "QR Code Expired:\n$errorBody\n\nPlease scan a new QR code from the faculty dashboard."
                                }
                                errorBody.contains("already marked") -> {
                                    "Attendance Already Marked:\n$errorBody"
                                }
                                errorBody.contains("Invalid QR token") -> {
                                    "Invalid QR Code:\n$errorBody\n\nPlease scan a valid QR code."
                                }
                                else -> {
                                    "Bad Request (400):\n$errorBody\n\nPlease check:\n- QR code is valid and not expired\n- All information is correct"
                                }
                            }
                        }
                        404 -> {
                            "Endpoint not found (404). Check if the API URL is correct."
                        }
                        500 -> {
                            "Server error (500): $errorBody\n\nPlease try again or contact support."
                        }
                        else -> "HTTP Error ${e.code()}: $errorBody"
                    }
                    showError(errorMessage)
                }
            } catch (e: Exception) {
                Log.e(TAG, "Error marking attendance", e)
                Log.e(TAG, "Exception type: ${e.javaClass.simpleName}")
                Log.e(TAG, "Exception message: ${e.message}")
                e.printStackTrace()
                
                withContext(Dispatchers.Main) {
                    val currentUrl = ApiClient.getCurrentBaseUrl(applicationContext)
                    val errorMessage = when {
                        e.message?.contains("Unable to resolve host") == true -> {
                            "Network error: Cannot reach server.\n\nCurrent API URL: $currentUrl\n\nCheck:\n- Your internet connection\n- The API URL in settings\n- Backend server is running"
                        }
                        e.message?.contains("SocketTimeoutException") == true -> {
                            "Request timeout. Check your internet connection.\n\nCurrent API URL: $currentUrl"
                        }
                        e.message?.contains("ConnectException") == true -> {
                            "Cannot connect to server.\n\nCurrent API URL: $currentUrl\n\nMake sure:\n- Backend server is running\n- URL is correct in settings"
                        }
                        else -> "Error: ${e.message ?: e.toString()}\n\nCurrent API URL: $currentUrl\n\nCheck logs for details."
                    }
                    showError(errorMessage)
                }
            } finally {
                isProcessing = false
            }
        }
    }

    private fun showSuccess(message: String) {
        AlertDialog.Builder(this)
            .setTitle("Success")
            .setMessage(message)
            .setPositiveButton("OK") { _, _ -> finish() }
            .setCancelable(false)
            .show()
    }

    private fun showError(message: String) {
        AlertDialog.Builder(this)
            .setTitle("Error")
            .setMessage(message)
            .setPositiveButton("Try Again") { _, _ -> isProcessing = false }
            .show()
        binding.tvStatus.text = "Scanning..."
    }

    override fun onDestroy() {
        super.onDestroy()
        cameraExecutor.shutdown()
    }

    companion object {
        private const val TAG = "ScanActivity"
    }
}
