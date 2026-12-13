package com.exitapp.glass

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Shader
import android.os.Build
import android.view.ViewTreeObserver
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.views.ExpoView
import kotlin.math.roundToInt

/**
 * The backdrop of a bar that floats over scrolling content: a progressive blur of the content behind it, under
 * a tint of the page colour that keeps the bar's own text readable. Both fade out toward the content, so the
 * bar has no edge. It must sit beside its [ExitGlassTargetView], never inside it: it draws the target's content,
 * and inside the target it would have to draw itself.
 */
@SuppressLint("ViewConstructor")
class ExitGlassView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  private var targetId: Int? = null
  private var target: ExitGlassTargetView? = null
  private var edge = GlassEdge.TOP
  private var tintColor = Color.BLACK
  private var tintOpacity = 0.7f

  private val blur: GlassBlur? =
    if (Build.VERSION.SDK_INT >= 31) GlassBlur(resources.displayMetrics.density) else null
  private val tint = Paint()
  private var needsLayout = true
  private var wasBlurred = false

  private val location = IntArray(2)
  private val targetLocation = IntArray(2)
  private var offsetX = 0
  private var offsetY = 0

  // The blurred copies are cut out of the target at this view's position, so a move of either one (a layout
  // change, a screen sliding in) has to redraw them. Scrolling inside the target needs nothing: see the target.
  private val beforeDraw = ViewTreeObserver.OnPreDrawListener {
    if (target == null) resolveTarget()
    if (updateOffset()) invalidate()
    true
  }

  init {
    setWillNotDraw(false)
  }

  fun setTargetId(id: Int?) {
    if (id == targetId) return
    targetId = id
    target = null
    resolveTarget()
    invalidate()
  }

  fun setEdge(value: GlassEdge) {
    if (value == edge) return
    edge = value
    needsLayout = true
    invalidate()
  }

  fun setTintColor(value: Int) {
    if (value == tintColor) return
    tintColor = value
    needsLayout = true
    invalidate()
  }

  fun setTintOpacity(value: Float) {
    if (value == tintOpacity) return
    tintOpacity = value
    needsLayout = true
    invalidate()
  }

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    viewTreeObserver.addOnPreDrawListener(beforeDraw)
  }

  override fun onDetachedFromWindow() {
    viewTreeObserver.removeOnPreDrawListener(beforeDraw)
    super.onDetachedFromWindow()
  }

  override fun onSizeChanged(w: Int, h: Int, oldw: Int, oldh: Int) {
    super.onSizeChanged(w, h, oldw, oldh)
    needsLayout = true
  }

  override fun onDraw(canvas: Canvas) {
    super.onDraw(canvas)
    if (width == 0 || height == 0) return

    val content = if (blur != null && canvas.isHardwareAccelerated) target?.contentNode else null
    val blurred = content != null
    if (needsLayout || blurred != wasBlurred) {
      if (needsLayout) blur?.layout(width, height, edge)
      layoutTint(blurred)
      needsLayout = false
      wasBlurred = blurred
    }

    if (blur != null && content != null) {
      blur.draw(canvas, content, offsetX, offsetY, tintColor or OPAQUE)
    }
    canvas.drawRect(0f, 0f, width.toFloat(), height.toFloat(), tint)
  }

  // The target mounts before this view in every layout we have, but nothing guarantees it: retry until found.
  private fun resolveTarget() {
    val id = targetId ?: return
    target = runCatching { appContext.findView<ExitGlassTargetView>(id) }.getOrNull()
  }

  private fun updateOffset(): Boolean {
    val current = target ?: return false
    getLocationInWindow(location)
    current.getLocationInWindow(targetLocation)
    val x = location[0] - targetLocation[0]
    val y = location[1] - targetLocation[1]
    if (x == offsetX && y == offsetY) return false
    offsetX = x
    offsetY = y
    return true
  }

  private fun layoutTint(blurred: Boolean) {
    // Without a blur (before Android 12) sharp content would show through the bar's text: tint almost solid.
    val strongest = if (blurred) tintOpacity else maxOf(tintOpacity, UNBLURRED_TINT)
    val rgb = tintColor and 0x00FFFFFF
    val colors = GlassEase.ALPHAS
      .map { ((it * strongest * 255).roundToInt() shl 24) or rgb }
      .toIntArray()
    // Clear on the content side, strongest from a little past halfway, where a bar keeps its labels.
    val clearY = if (edge == GlassEdge.TOP) height.toFloat() else 0f
    val fullY = if (edge == GlassEdge.TOP) height * (1f - TINT_FULL_AT) else height * TINT_FULL_AT
    tint.shader = LinearGradient(0f, clearY, 0f, fullY, colors, GlassEase.STOPS, Shader.TileMode.CLAMP)
  }

  private companion object {
    const val OPAQUE = 0xFF000000.toInt()
    const val UNBLURRED_TINT = 0.94f
    const val TINT_FULL_AT = 0.62f
  }
}
