package com.bookbazar

import android.app.Activity
import android.os.Bundle
import android.widget.TextView
import android.widget.Toast

class NativeDetailAddressActivity : Activity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_native_detail_address)
        findViewById<TextView>(R.id.detail_back).setOnClickListener { finish() }
        findViewById<android.view.View>(R.id.detail_confirm).setOnClickListener {
            Toast.makeText(this, "Address saved", Toast.LENGTH_SHORT).show()
            finishAffinity()
        }
    }
}
