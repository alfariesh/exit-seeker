package com.exitapp.glass

import android.graphics.Canvas
import android.graphics.Color
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.PorterDuff
import android.graphics.PorterDuffXfermode
import android.graphics.RenderEffect
import android.graphics.RenderNode
import android.graphics.Shader
import androidx.annotation.RequiresApi
import kotlin.math.roundToInt

enum class GlassEdge { TOP, BOTTOM }

/** A smoothstep curve in six stops: a linear fade shows a visible line where it starts and where it ends. */
internal object GlassEase {
  val STOPS = floatArrayOf(0f, 0.2f, 0.4f, 0.6f, 0.8f, 1f)
  val ALPHAS = floatArrayOf(0f, 0.104f, 0.352f, 0.648f, 0.896f, 1f)
}

/**
 * A progressive blur: sharp where the bar meets the content, strongest at the screen edge.
 *
 * Android has no blur whose radius varies across a view, so the content is drawn a few times, each copy blurred
 * a little more than the last and each faded in further toward the screen edge. Between two copies the eye sees
 * a blend of their radii, which reads as one blur that grows steadily. Every copy covers only the strip in which
 * it can be seen, so together they blur about twice the bar's area per frame.
 *
 * Positions are fractions of the bar's height, measured from the content side (0) to the screen edge (1).
 */
@RequiresApi(31)
internal class GlassBlur(density: Float) {
  private class Level(radiusPx: Float, val fadeFrom: Float, val fadeTo: Float, val until: Float) {
    val node = RenderNode("ExitGlassLevel").apply {
      // CLAMP repeats the outermost pixels instead of fading to nothing at the screen edge.
      setRenderEffect(RenderEffect.createBlurEffect(radiusPx, radiusPx, Shader.TileMode.CLAMP))
    }

    // Drawn over the copy with DST_IN: keeps the copy where the gradient is opaque, removes it where it is clear.
    val mask = Paint().apply { xfermode = PorterDuffXfermode(PorterDuff.Mode.DST_IN) }
  }

  // Each level fades in over [fadeFrom, fadeTo] and is needed until the next one is fully opaque.
  private val levels = listOf(
    Level(2f * density, 0f, 0.22f, 0.45f),
    Level(6f * density, 0.18f, 0.45f, 0.7f),
    Level(14f * density, 0.4f, 0.7f, 1f),
    Level(28f * density, 0.65f, 0.95f, 1f)
  )

  fun layout(width: Int, height: Int, edge: GlassEdge) {
    for (level in levels) {
      // The strip of the bar this level covers, in the bar's own pixels.
      val top: Int
      val bottom: Int
      if (edge == GlassEdge.TOP) {
        top = (height * (1f - level.until)).roundToInt()
        bottom = (height * (1f - level.fadeFrom)).roundToInt()
      } else {
        top = (height * level.fadeFrom).roundToInt()
        bottom = (height * level.until).roundToInt()
      }
      level.node.setPosition(0, top, width, bottom)

      // The fade in the strip's own coordinates: clear on the content side, opaque from `fadeTo` on.
      val clearY: Float
      val opaqueY: Float
      if (edge == GlassEdge.TOP) {
        clearY = (bottom - top).toFloat()
        opaqueY = height * (1f - level.fadeTo) - top
      } else {
        clearY = 0f
        opaqueY = height * level.fadeTo - top
      }
      level.mask.shader = LinearGradient(
        0f, clearY, 0f, opaqueY,
        GlassEase.ALPHAS.map { Color.argb((it * 255).roundToInt(), 0, 0, 0) }.toIntArray(),
        GlassEase.STOPS,
        Shader.TileMode.CLAMP
      )
    }
  }

  /**
   * Draws the blurred copies of [content] onto [canvas]. [offsetX] and [offsetY] say where the bar sits inside
   * the content; [backdrop] is painted under the content so that a see-through target cannot leave holes
   * through which the sharp original would show.
   */
  fun draw(canvas: Canvas, content: RenderNode, offsetX: Int, offsetY: Int, backdrop: Int) {
    for (level in levels) {
      val node = level.node
      if (node.width <= 0 || node.height <= 0) continue
      val recording = node.beginRecording()
      try {
        recording.drawColor(backdrop)
        recording.save()
        recording.translate(-offsetX.toFloat(), -(offsetY + node.top).toFloat())
        recording.drawRenderNode(content)
        recording.restore()
        recording.drawRect(0f, 0f, node.width.toFloat(), node.height.toFloat(), level.mask)
      } finally {
        node.endRecording()
      }
      canvas.drawRenderNode(node)
    }
  }
}
