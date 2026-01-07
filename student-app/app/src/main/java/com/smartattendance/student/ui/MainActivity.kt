package com.smartattendance.student.ui

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Bundle
import android.widget.Toast
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import com.smartattendance.student.databinding.ActivityMainBinding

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

        binding.btnLogin.setOnClickListener {
            val studentId = binding.etStudentId.text.toString().trim()
            if (studentId.isNotEmpty()) {
                checkPermissionsAndStart(studentId)
            } else {
                binding.etStudentId.error = "Enter Student ID"
            }
        }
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
