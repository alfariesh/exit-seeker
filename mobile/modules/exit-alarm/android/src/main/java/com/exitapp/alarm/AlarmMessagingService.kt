package com.exitapp.alarm

import android.app.NotificationManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import android.util.Log
import androidx.core.app.NotificationManagerCompat
import com.google.firebase.messaging.RemoteMessage
import expo.modules.notifications.service.ExpoFirebaseMessagingService
import expo.modules.notifications.service.delegates.ExpoHandlingDelegate

/**
 * The app's Firebase service, in place of expo-notifications' own (the config plugin removes that one). An
 * alarm-level push that arrives while Exit is not on screen rings the full-screen alarm; everything else, and an
 * alarm that cannot start a foreground service, takes the expo-notifications path unchanged. With Exit on screen
 * the app gets the push and rings through [ExitAlarmModule].
 */
class AlarmMessagingService : ExpoFirebaseMessagingService() {
  override fun onMessageReceived(remoteMessage: RemoteMessage) {
    if (shouldRing(remoteMessage)) {
      try {
        AlarmRingService.start(this, remoteMessage)
        return
      } catch (error: Exception) {
        // ForegroundServiceStartNotAllowedException when Android lowered the push's priority, for example.
        Log.w(TAG, "Full-screen alarm could not start; showing the baseline notification", error)
      }
    }
    super.onMessageReceived(remoteMessage)
  }

  private fun shouldRing(message: RemoteMessage): Boolean =
    message.data["channelId"] == AlarmIds.ALARM_CHANNEL &&
      // Only a high-priority push may start a foreground service from the background.
      message.priority == RemoteMessage.PRIORITY_HIGH &&
      !ExpoHandlingDelegate(this).isAppInForeground() &&
      canShowRing()

  /**
   * The ring is stopped from its notification. With Exit's notifications off, or the ring channel blocked, it would
   * be three minutes of sound with nothing to tap; the push then takes the baseline path, which shows nothing, as
   * the user chose. (A push still arrives then: the server does not know about the phone's setting.)
   */
  private fun canShowRing(): Boolean {
    if (!NotificationManagerCompat.from(this).areNotificationsEnabled()) return false
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return true
    // Not created yet is fine: the ring service creates it before it posts.
    val channel = getSystemService(NotificationManager::class.java).getNotificationChannel(AlarmIds.RING_CHANNEL)
    return channel == null || channel.importance != NotificationManager.IMPORTANCE_NONE
  }

  private companion object {
    const val TAG = "ExitAlarm"
  }
}

/** Swiping the alarm notification away stops the sound too. */
class AlarmStopReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent?) {
    AlarmRingService.stop(context)
  }
}
