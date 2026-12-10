package com.bookbazar

import android.app.Activity
import android.app.AlertDialog
import android.app.DatePickerDialog
import android.app.Dialog
import android.content.Intent
import android.graphics.Color
import android.graphics.drawable.ColorDrawable
import android.os.Bundle
import android.view.Gravity
import android.view.View
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import java.text.DateFormat
import java.util.Calendar

class NativeCheckoutActivity : Activity() {
    private lateinit var selectedDelivery: TextView
    private lateinit var selectedPayment: TextView
    private val calendar = Calendar.getInstance()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_native_checkout)

        selectedDelivery = findViewById(R.id.selected_delivery)
        selectedPayment = findViewById(R.id.selected_payment)

        findViewById<TextView>(R.id.checkout_back).setOnClickListener { finish() }
        findViewById<TextView>(R.id.payment_details).setOnClickListener { showPaymentDetails() }
        findViewById<TextView>(R.id.change_address).setOnClickListener {
            startActivity(Intent(this, NativeLocationActivity::class.java))
        }
        findViewById<android.view.View>(R.id.delivery_date).setOnClickListener { showDeliverySheet() }
        findViewById<android.view.View>(R.id.payment_method).setOnClickListener { showPaymentOptions() }
        findViewById<android.view.View>(R.id.place_order).setOnClickListener {
            Toast.makeText(this, "Order placed successfully", Toast.LENGTH_SHORT).show()
            finish()
        }
    }

    private fun showPaymentDetails() {
        val dialog = Dialog(this)
        dialog.setContentView(R.layout.dialog_payment_details)
        dialog.window?.apply {
            setBackgroundDrawable(ColorDrawable(Color.TRANSPARENT))
            setLayout(-1, -2)
            setGravity(Gravity.BOTTOM)
        }
        dialog.show()
        dialog.window?.setLayout(-1, -2)

        val items = dialog.findViewById<LinearLayout>(R.id.payment_details_items)
        addPaymentRow(items, "Book items", "$87.10")
    }

    private fun addPaymentRow(container: LinearLayout, label: String, value: String) {
        val row = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            setPadding(0, 0, 0, 8)
        }
        val name = TextView(this).apply {
            text = label
            textSize = 10f
            includeFontPadding = false
            setTextColor(getColor(R.color.checkout_muted))
            layoutParams = LinearLayout.LayoutParams(0, -2, 1f)
        }
        val amount = TextView(this).apply {
            text = value
            textSize = 10f
            includeFontPadding = false
            textAlignment = View.TEXT_ALIGNMENT_VIEW_END
            setTextColor(getColor(R.color.checkout_muted))
            layoutParams = LinearLayout.LayoutParams(-2, -2)
        }
        row.addView(name)
        row.addView(amount)
        container.addView(row)
    }

    private fun showPaymentOptions() {
        val options = arrayOf("KNET", "Credit Card")
        AlertDialog.Builder(this)
            .setTitle("Your Payments")
            .setSingleChoiceItems(options, if (selectedPayment.text == "Credit Card") 1 else 0) { dialog, which ->
                selectedPayment.text = options[which]
                dialog.dismiss()
            }
            .show()
    }

    private fun showDeliverySheet() {
        val now = Calendar.getInstance()
        val tomorrow = Calendar.getInstance().apply { add(Calendar.DAY_OF_YEAR, 1) }
        val labels = arrayOf(
            "Today\n${DateFormat.getDateInstance(DateFormat.MEDIUM).format(now.time)}",
            "Tomorrow\n${DateFormat.getDateInstance(DateFormat.MEDIUM).format(tomorrow.time)}",
            "Pick a date"
        )
        AlertDialog.Builder(this)
            .setTitle("Delivery date")
            .setItems(labels) { _, which ->
                if (which == 2) showDatePicker() else showTimeOptions(labels[which])
            }
            .show()
    }

    private fun showDatePicker() {
        DatePickerDialog(this, { _, year, month, day ->
            calendar.set(year, month, day)
            showTimeOptions(DateFormat.getDateInstance(DateFormat.MEDIUM).format(calendar.time))
        }, calendar.get(Calendar.YEAR), calendar.get(Calendar.MONTH), calendar.get(Calendar.DAY_OF_MONTH)).apply {
            datePicker.minDate = System.currentTimeMillis()
            show()
        }
    }

    private fun showTimeOptions(dateLabel: String) {
        val start = Calendar.getInstance().apply { set(Calendar.MINUTE, 0); set(Calendar.SECOND, 0); add(Calendar.HOUR_OF_DAY, 1) }
        val second = Calendar.getInstance().apply { timeInMillis = start.timeInMillis; add(Calendar.HOUR_OF_DAY, 2) }
        val labels = arrayOf(
            "$dateLabel\n${hourLabel(start)} - ${hourLabel(start, 1)}",
            "$dateLabel\n${hourLabel(second)} - ${hourLabel(second, 1)}"
        )
        AlertDialog.Builder(this).setTitle("Delivery time").setItems(labels) { _, which ->
            selectedDelivery.text = labels[which].replace("\n", " ")
        }.show()
    }

    private fun hourLabel(value: Calendar, offset: Int = 0): String {
        val copy = Calendar.getInstance().apply { timeInMillis = value.timeInMillis; add(Calendar.HOUR_OF_DAY, offset) }
        return DateFormat.getTimeInstance(DateFormat.SHORT).format(copy.time)
    }

    private fun showAddressMessage() {
        Toast.makeText(this, "Address editor is ready for the next native screen", Toast.LENGTH_SHORT).show()
    }
}
