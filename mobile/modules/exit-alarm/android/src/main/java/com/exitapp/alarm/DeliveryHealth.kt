package com.exitapp.alarm

import android.app.Activity
import android.app.NotificationManager
import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.PowerManager
import android.provider.Settings
import androidx.core.app.NotificationManagerCompat

/**
 * What decides whether an alarm reaches the owner (ARCHITECTURE.md §7 "Delivery health check"), read from the
 * phone's real settings each time. The app turns it into rows with a fix each.
 */
internal object DeliveryHealth {
  fun read(context: Context): Map<String, Any?> {
    val manager = context.getSystemService(NotificationManager::class.java)
    val power = context.getSystemService(PowerManager::class.java)
    return mapOf(
      "notifications" to NotificationManagerCompat.from(context).areNotificationsEnabled(),
      "ringChannel" to channelState(manager, AlarmIds.RING_CHANNEL),
      "alarmChannel" to channelState(manager, AlarmIds.ALARM_CHANNEL),
      "ringChannelBypassesDnd" to channelBypassesDnd(manager),
      // The alarm is posted in the alarm category and plays on the alarm stream, so Do Not Disturb lets it ring
      // whenever it lets alarms through. This reads the main Do Not Disturb mode; other modes need policy access.
      "dndAllowsAlarms" to dndAllowsAlarms(manager),
      // Android 14 made full-screen alarms a permission the user grants in Settings; before, it came with install.
      "fullScreen" to if (Build.VERSION.SDK_INT >= 34) manager.canUseFullScreenIntent() else true,
      "batteryUnrestricted" to power.isIgnoringBatteryOptimizations(context.packageName),
      "manufacturer" to Build.MANUFACTURER.lowercase(),
      "sdk" to Build.VERSION.SDK_INT,
    )
  }

  private fun channelState(manager: NotificationManager, id: String): String {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return "ok"
    val channel = manager.getNotificationChannel(id) ?: return "missing"
    return when {
      channel.importance == NotificationManager.IMPORTANCE_NONE -> "blocked"
      // Below high a notification makes no sound and does not appear at the top or over the lock screen.
      channel.importance < NotificationManager.IMPORTANCE_HIGH -> "quiet"
      else -> "ok"
    }
  }

  private fun dndAllowsAlarms(manager: NotificationManager): Boolean =
    (manager.notificationPolicy.priorityCategories and NotificationManager.Policy.PRIORITY_CATEGORY_ALARMS) != 0

  private fun channelBypassesDnd(manager: NotificationManager): Boolean {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return false
    return manager.getNotificationChannel(AlarmIds.RING_CHANNEL)?.canBypassDnd() == true
  }

  /** Opens the system screen that fixes one row. Returns false when the phone has no such screen. */
  fun openSettings(context: Context, activity: Activity?, target: String, channelId: String?): Boolean {
    val pkg = context.packageName
    val packageUri = Uri.parse("package:$pkg")
    val appDetails = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, packageUri)
    val intent = when (target) {
      "notifications" -> Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, pkg)
      "channel" -> Intent(Settings.ACTION_CHANNEL_NOTIFICATION_SETTINGS)
        .putExtra(Settings.EXTRA_APP_PACKAGE, pkg)
        .putExtra(Settings.EXTRA_CHANNEL_ID, channelId ?: AlarmIds.RING_CHANNEL)
      "fullScreen" -> if (Build.VERSION.SDK_INT >= 34) {
        Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, packageUri)
      } else {
        appDetails
      }
      // The direct question ("Let Exit always run in the background?") needs REQUEST_IGNORE_BATTERY_OPTIMIZATIONS.
      "battery" -> Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, packageUri)
      "dnd" -> Intent(Settings.ACTION_ZEN_MODE_PRIORITY_SETTINGS)
      else -> appDetails
    }
    return start(context, activity, intent) || start(context, activity, appDetails)
  }

  private fun start(context: Context, activity: Activity?, intent: Intent): Boolean = try {
    if (activity != null) {
      activity.startActivity(intent)
    } else {
      context.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }
    true
  } catch (_: ActivityNotFoundException) {
    false
  } catch (_: SecurityException) {
    false
  }
}
