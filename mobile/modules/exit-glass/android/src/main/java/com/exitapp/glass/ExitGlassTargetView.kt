package com.exitapp.glass

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Canvas
import android.graphics.RenderNode
import android.os.Build
import androidx.annotation.RequiresApi
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.views.ExpoView

/**
 * Holds the content a glass bar blurs. Its children are drawn into a render node of their own, so an
 * [ExitGlassView] beside it can draw the same content a second time, blurred. The node refers to the children's
 * own nodes: when they scroll or change, every place the node is drawn follows without this view redrawing.
 */
@SuppressLint("ViewConstructor")
class ExitGlassTargetView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  // Blurring needs RenderEffect (Android 12). Below that the bars are tinted only and nothing reads the content.
  private val content: ContentNode? = if (Build.VERSION.SDK_INT >= 31) ContentNode() else null

  /** The recorded content, or null when there is none to blur (old Android, or not drawn yet). */
  @get:RequiresApi(31)
  internal val contentNode: RenderNode?
    get() = content?.node?.takeIf { it.hasDisplayList() }

  override fun dispatchDraw(canvas: Canvas) {
    val node = content?.node
    if (node == null || !canvas.isHardwareAccelerated) {
      super.dispatchDraw(canvas)
      return
    }
    node.setPosition(0, 0, width, height)
    val recording = node.beginRecording()
    try {
      super.dispatchDraw(recording)
    } finally {
      node.endRecording()
    }
    canvas.drawRenderNode(node)
  }

  // Kept in a class of its own so that RenderNode is never touched on Android versions that lack it.
  @RequiresApi(29)
  private class ContentNode {
    val node = RenderNode("ExitGlassTarget")
  }
}
