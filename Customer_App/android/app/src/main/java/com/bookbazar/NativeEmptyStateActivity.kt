package com.bookbazar

import android.app.Activity
import android.os.Bundle
import android.widget.TextView
import android.graphics.Color

class NativeEmptyStateActivity : Activity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_native_empty_state)
        val notification = intent.getBooleanExtra("notification", false)
        findViewById<TextView>(R.id.state_title).text = if (notification) "Notification" else "My Cart"
        findViewById<TextView>(R.id.state_message).text = if (notification) "There is no notifications" else "There is no products"
        findViewById<TextView>(R.id.state_icon).text = if (notification) "♧" else "▱"
        findViewById<TextView>(R.id.state_back).setOnClickListener { finish() }
        if (notification) {
            findViewById<android.view.View>(R.id.cart_tabs).visibility = android.view.View.GONE
            findViewById<android.view.View>(R.id.native_bottom_nav).visibility = android.view.View.GONE
            findViewById<TextView>(R.id.state_subtitle).text = "You are all caught up"
            findViewById<TextView>(R.id.state_action).visibility = android.view.View.GONE
        } else {
            val itemsTab = findViewById<TextView>(R.id.items_tab)
            val ordersTab = findViewById<TextView>(R.id.orders_tab)
            itemsTab.setOnClickListener { selectCartTab(itemsTab, ordersTab, false) }
            ordersTab.setOnClickListener { selectCartTab(ordersTab, itemsTab, true) }
            findViewById<TextView>(R.id.state_action).setOnClickListener { finish() }
        }
    }

    private fun selectCartTab(selected: TextView, other: TextView, orders: Boolean) {
        selected.setBackgroundResource(R.drawable.native_cart_gradient)
        selected.setTextColor(Color.WHITE)
        other.background = null
        other.setTextColor(getColor(R.color.checkout_muted))
        findViewById<TextView>(R.id.state_message).text = if (orders) "There is no orders" else "There is no products"
        findViewById<TextView>(R.id.state_subtitle).text = if (orders) "Your completed orders will appear here" else "Your added books will appear here"
    }
}
