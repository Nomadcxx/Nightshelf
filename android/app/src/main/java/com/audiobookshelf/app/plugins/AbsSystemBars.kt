package com.audiobookshelf.app.plugins

import android.graphics.Canvas
import android.graphics.Color
import android.graphics.ColorFilter
import android.graphics.Paint
import android.graphics.PixelFormat
import android.graphics.drawable.Drawable
import android.os.Build
import android.view.View
import androidx.core.view.WindowCompat
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin

/** One colour above the middle of the view, another below it. */
private class SplitDrawable(top: Int, bottom: Int) : Drawable() {
  private val topPaint = Paint().apply { color = top }
  private val bottomPaint = Paint().apply { color = bottom }

  override fun draw(canvas: Canvas) {
    val middle = bounds.exactCenterY()
    canvas.drawRect(bounds.left.toFloat(), bounds.top.toFloat(), bounds.right.toFloat(), middle, topPaint)
    canvas.drawRect(bounds.left.toFloat(), middle, bounds.right.toFloat(), bounds.bottom.toFloat(), bottomPaint)
  }

  override fun setAlpha(alpha: Int) {}
  override fun setColorFilter(colorFilter: ColorFilter?) {}

  @Deprecated("Deprecated in Java")
  override fun getOpacity() = PixelFormat.OPAQUE
}

/**
 * Colours the areas behind the status and navigation bars.
 *
 * From Android 15 the system draws the app edge to edge and ignores
 * `statusBarColor` and `navigationBarColor`. MainActivity insets the web view by
 * the size of the bars, so what shows behind them is the web view's parent.
 */
@CapacitorPlugin(name = "AbsSystemBars")
class AbsSystemBars : Plugin() {
  @PluginMethod
  fun setColors(call: PluginCall) {
    val top: Int
    val bottom: Int
    try {
      top = Color.parseColor(call.getString("top") ?: "")
      bottom = Color.parseColor(call.getString("bottom") ?: "")
    } catch (error: RuntimeException) {
      call.reject("Invalid colour")
      return
    }

    activity.runOnUiThread {
      val window = activity.window
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.VANILLA_ICE_CREAM) {
        @Suppress("DEPRECATION")
        window.statusBarColor = top
        @Suppress("DEPRECATION")
        window.navigationBarColor = bottom
      }
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
        window.isNavigationBarContrastEnforced = false
      }
      WindowCompat.getInsetsController(window, window.decorView).apply {
        isAppearanceLightStatusBars = false
        isAppearanceLightNavigationBars = false
      }
      (bridge.webView.parent as? View)?.background = SplitDrawable(top, bottom)
      call.resolve()
    }
  }
}
