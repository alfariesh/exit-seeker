package com.exitapp.alarm

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.view.WindowManager
import expo.modules.core.interfaces.Package
import expo.modules.core.interfaces.ReactActivityLifecycleListener
import java.lang.ref.WeakReference

/** Found by Expo autolinking (a `*Package.kt` implementing `Package`); hooks the app's main activity. */
class ExitAlarmPackage : Package {
  override fun createReactActivityLifecycleListeners(activityContext: Context): List<ReactActivityLifecycleListener> =
    listOf(AlarmActivityListener(activityContext as? Activity))
}

private class AlarmActivityListener(activity: Activity?) : ReactActivityLifecycleListener {
  private val activity = WeakReference(activity)

  override fun onCreate(activity: Activity, savedInstanceState: Bundle?) {
    LockScreen.showIfAlarm(activity, activity.intent)
  }

  override fun onNewIntent(intent: Intent?): Boolean {
    activity.get()?.let { LockScreen.showIfAlarm(it, intent) }
    return false
  }
}

/**
 * Lets the alarm screen show over the lock screen and wake it — only for a launch by the full-screen alarm while it
 * rings, never as a standing setting (ARCHITECTURE.md §7 put `showWhenLocked` in the manifest; that would open the
 * whole app, and the wallet flows in it, to anyone holding the locked phone, D-045). The app calls [release] when
 * the alarm screen closes; selling asks Android to unlock first.
 */
internal object LockScreen {
  private var shownOn = WeakReference<Activity>(null)

  fun showIfAlarm(activity: Activity, intent: Intent?) {
    if (intent?.getBooleanExtra(AlarmIds.EXTRA_LOCK_SCREEN, false) != true) return
    intent.removeExtra(AlarmIds.EXTRA_LOCK_SCREEN)
    if (!AlarmState.ringing) return
    set(activity, true)
    shownOn = WeakReference(activity)
    AlarmState.launchedForAlarm = true
  }

  /** Must run on the main thread. */
  fun release() {
    shownOn.get()?.let { set(it, false) }
    shownOn = WeakReference(null)
  }

  @Suppress("DEPRECATION")
  private fun set(activity: Activity, on: Boolean) {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
      activity.setShowWhenLocked(on)
      activity.setTurnScreenOn(on)
    } else {
      val flags = WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON
      if (on) activity.window.addFlags(flags) else activity.window.clearFlags(flags)
    }
  }
}
