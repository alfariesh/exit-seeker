package com.exitapp.glass

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class ExitGlassModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("ExitGlass")

    View(ExitGlassView::class) {
      Name("ExitGlassView")

      Prop("targetId") { view: ExitGlassView, targetId: Int? ->
        view.setTargetId(targetId)
      }

      Prop("edge") { view: ExitGlassView, edge: String ->
        view.setEdge(if (edge == "bottom") GlassEdge.BOTTOM else GlassEdge.TOP)
      }

      Prop("tintColor") { view: ExitGlassView, color: Int ->
        view.setTintColor(color)
      }

      Prop("tintOpacity") { view: ExitGlassView, opacity: Float ->
        view.setTintOpacity(opacity)
      }
    }

    View(ExitGlassTargetView::class) {
      Name("ExitGlassTargetView")
    }
  }
}
