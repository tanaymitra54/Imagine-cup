package com.smartattendance.student.ui

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Bundle
import android.widget.EditText
import android.widget.Toast
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import com.smartattendance.student.api.ApiClient
import com.smartattendance.student.databinding.ActivityMainBinding
import com.smartattendance.student.utils.PreferencesHelper

class MainActivity : AppCompatActivity() {

    private lateinit var binding: ActivityMainBinding

    // Permission launcher - only camera permission needed
    private val requestPermissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { isGranted ->
        if (isGranted) {
            startScanActivity()
        } else {
            Toast.makeText(this, "Camera permission required to scan QR codes", Toast.LENGTH_SHORT).show()
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivityMainBinding.inflate(layoutInflater)
        setContentView(binding.root)

        // Show current API URL in a subtitle or info
        updateApiUrlDisplay()

        binding.btnLogin.setOnClickListener {
            val studentId = binding.etStudentId.text.toString().trim()
            if (studentId.isNotEmpty()) {
                checkPermissionsAndStart(studentId)
            } else {
                binding.etStudentId.error = "Enter Student ID"
            }
        }

        // Add long press on login button to open settings
        binding.btnLogin.setOnLongClickListener {
            showApiUrlDialog()
            true
        }
    }

    private fun updateApiUrlDisplay() {
        val currentUrl = PreferencesHelper.getBaseUrl(this)
        // You can add a TextView to show this, or just log it
        // For now, we'll show it in a toast when long-pressing
    }

    private fun showApiUrlDialog() {
        val currentUrl = PreferencesHelper.getBaseUrl(this)
        val input = EditText(this)
        input.hint = "Enter API Base URL (e.g., https://xxxxx.ngrok.io)"
        input.setText(currentUrl)

        AlertDialog.Builder(this)
            .setTitle("Configure API URL")
            .setMessage("Enter the base URL of your backend server.\n\nFor ngrok: https://xxxxx.ngrok.io\nFor local network: http://YOUR_IP:5001")
            .setView(input)
            .setPositiveButton("Save") { _, _ ->
                val newUrl = input.text.toString().trim()
                if (newUrl.isNotEmpty()) {
                    PreferencesHelper.setBaseUrl(this, newUrl)
                    // Reset API client to use new URL
                    ApiClient.reset()
                    Toast.makeText(
                        this,
                        "API URL updated to: ${PreferencesHelper.getApiUrl(this)}",
                        Toast.LENGTH_LONG
                    ).show()
                    updateApiUrlDisplay()
                } else {
                    Toast.makeText(this, "URL cannot be empty", Toast.LENGTH_SHORT).show()
                }
            }
            .setNeutralButton("Get from Server") { _, _ ->
                // Try to fetch ngrok URL from backend
                fetchNgrokUrlFromServer()
            }
            .setNegativeButton("Cancel", null)
            .show()
    }

    private fun fetchNgrokUrlFromServer() {
        // This would make a request to the current server to get ngrok URL
        // For now, show instructions
        AlertDialog.Builder(this)
            .setTitle("Get Ngrok URL")
            .setMessage(
                "To get the ngrok URL automatically:\n\n" +
                "1. Make sure backend is running with USE_NGROK=true\n" +
                "2. Visit: http://YOUR_SERVER/api/ngrok-url\n" +
                "3. Copy the ngrokUrl value\n" +
                "4. Paste it in the URL field\n\n" +
                "Or manually enter your ngrok URL here."
            )
            .setPositiveButton("OK", null)
            .show()
    }

    private fun checkPermissionsAndStart(studentId: String) {
        val cameraPermission = ContextCompat.checkSelfPermission(this, Manifest.permission.CAMERA)

        if (cameraPermission == PackageManager.PERMISSION_GRANTED) {
            startScanActivity(studentId)
        } else {
            requestPermissionLauncher.launch(Manifest.permission.CAMERA)
        }
    }

    private fun startScanActivity(studentId: String? = null) {
        val id = studentId ?: binding.etStudentId.text.toString().trim()
        if (id.isEmpty()) return

        val intent = Intent(this, ScanActivity::class.java).apply {
            putExtra("STUDENT_ID", id)
        }
        startActivity(intent)
    }
}
