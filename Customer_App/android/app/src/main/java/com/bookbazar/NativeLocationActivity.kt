package com.bookbazar

import android.app.Activity
import android.content.Intent
import android.os.Bundle
import android.widget.TextView

class NativeLocationActivity : Activity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_native_location)
        findViewById<TextView>(R.id.location_back).setOnClickListener { finish() }
        findViewById<android.view.View>(R.id.location_confirm).setOnClickListener {
            startActivity(Intent(this, NativeDetailAddressActivity::class.java))
        }
    }
}
