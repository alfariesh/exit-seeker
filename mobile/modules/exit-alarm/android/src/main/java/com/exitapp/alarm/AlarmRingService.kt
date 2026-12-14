package com.exitapp.alarm

import android.app.Notification
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import android.util.Log
import androidx.core.content.ContextCompat
import androidx.core.content.IntentCompat
import com.google.firebase.messaging.RemoteMessage
import expo.modules.notifications.notifications.model.NotificationRequest
import expo.modules.notifications.notifications.model.RemoteNotificationContent
import expo.modules.notifications.notifications.model.triggers.FirebaseNotificationTrigger
import expo.modules.notifications.notifications.presentation.builders.ExpoNotificationBuilder
import expo.modules.notifications.service.NotificationsService
import expo.modules.notifications.service.delegates.SharedPreferencesNotificationCategoriesStore
import kotlinx.coroutines.runBlocking
import java.util.Date
import expo.modules.notifications.notifications.model.Notification as ExpoNotification

/**
 * Rings an alarm (ARCHITECTURE.md §7, stage 2). A foreground service, so the tone and the speech keep going with
 * the app closed; it owns the alarm notification, which carries a full-screen intent and the alarm category. The
 * notification's buttons are expo-notifications' own, so Exit now, Snooze and Dismiss reach the app exactly as with
 * the baseline alarm, and the app calls [stop] for each of them.
 */
class AlarmRingService : Service() {
  private val handler = Handler(Looper.getMainLooper())
  private var sound: AlarmSound? = null
  private var wakeLock: PowerManager.WakeLock? = null

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    val message = intent?.let { IntentCompat.getParcelableExtra(it, EXTRA_MESSAGE, RemoteMessage::class.java) }
    if (message == null) {
      stopSelf()
      return START_NOT_STICKY
    }
    try {
      ring(message)
    } catch (error: Exception) {
      Log.e(TAG, "Full-screen alarm failed; showing the baseline notification", error)
      fallBack(message)
    }
    return START_NOT_STICKY
  }

  private fun ring(message: RemoteMessage) {
    val payload = AlarmPayload.from(message)
    val notification = buildNotification(this, message)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
      startForeground(AlarmIds.NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK)
    } else {
      startForeground(AlarmIds.NOTIFICATION_ID, notification)
    }
    AlarmState.current = payload
    AlarmState.ringing = true

    // A second alarm while one rings takes its place.
    sound?.stop()
    handler.removeCallbacksAndMessages(null)
    sound = AlarmSound(
      this,
      payload.speech,
      playTone = AlarmPreferences.sound(this),
      speak = AlarmPreferences.voice(this),
    ).also { it.start() }
    holdWakeLock()
    handler.postDelayed(::timeOut, RING_LIMIT_MS)
  }

  // Never more than a few minutes of noise: the alarm then stays in the tray, silent, until it is answered.
  private fun timeOut() {
    sound?.stop()
    sound = null
    AlarmState.ringing = false
    LockScreen.release()
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
      stopForeground(STOP_FOREGROUND_DETACH)
    } else {
      @Suppress("DEPRECATION")
      stopForeground(false)
    }
    stopSelf()
  }

  private fun fallBack(message: RemoteMessage) {
    // Android stops an app whose foreground service never called startForeground; satisfy it, then leave.
    runCatching {
      val placeholder = androidx.core.app.NotificationCompat.Builder(this, AlarmIds.ALARM_CHANNEL)
        .setSmallIcon(statusBarIcon())
        .build()
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
        startForeground(AlarmIds.NOTIFICATION_ID, placeholder, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK)
      } else {
        startForeground(AlarmIds.NOTIFICATION_ID, placeholder)
      }
    }
    stopSelf()
    showBaseline(this, message)
  }

  // The white status-bar mark that expo-notifications writes from app.json (`notification_icon`). The launcher icon
  // is in colour and would show as a plain white square, so it is only the fallback.
  @android.annotation.SuppressLint("DiscouragedApi")
  private fun statusBarIcon(): Int =
    resources.getIdentifier("notification_icon", "drawable", packageName).takeIf { it != 0 } ?: applicationInfo.icon

  private fun holdWakeLock() {
    // A second alarm starts its own time limit; the lock taken for the first would run out before it.
    wakeLock?.takeIf { it.isHeld }?.release()
    wakeLock = getSystemService(PowerManager::class.java)
      .newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "exit:alarm")
      .apply { acquire(RING_LIMIT_MS + 5_000) }
  }

  override fun onDestroy() {
    handler.removeCallbacksAndMessages(null)
    sound?.stop()
    sound = null
    AlarmState.ringing = false
    wakeLock?.takeIf { it.isHeld }?.release()
    wakeLock = null
    super.onDestroy()
  }

  companion object {
    private const val TAG = "ExitAlarm"
    private const val EXTRA_MESSAGE = "com.exitapp.alarm.MESSAGE"
    private const val RING_LIMIT_MS = 3 * 60 * 1000L
    private const val REQUEST_FULL_SCREEN = 7301
    private const val REQUEST_STOP = 7302

    /** Starts ringing. Throws when Android does not allow a foreground service now; the caller falls back. */
    fun start(context: Context, message: RemoteMessage) {
      val intent = Intent(context, AlarmRingService::class.java).putExtra(EXTRA_MESSAGE, message)
      ContextCompat.startForegroundService(context, intent)
    }

    /** Stops the sound and takes the alarm notification away (also one left after the ring time ran out). */
    fun stop(context: Context) {
      context.stopService(Intent(context, AlarmRingService::class.java))
      context.getSystemService(NotificationManager::class.java).cancel(AlarmIds.NOTIFICATION_ID)
      AlarmState.ringing = false
      AlarmState.launchedForAlarm = false
      // Whatever screen the app is on, it never stays over the lock screen once the alarm is answered.
      Handler(Looper.getMainLooper()).post { LockScreen.release() }
    }

    /** The baseline alarm of Phase 4.2: expo-notifications shows the push on its own channel. */
    fun showBaseline(context: Context, message: RemoteMessage) {
      NotificationsService.receive(context, expoNotification(message))
    }

    private fun expoNotification(message: RemoteMessage): ExpoNotification {
      val request = NotificationRequest(
        AlarmPayload.identifierOf(message),
        RemoteNotificationContent(message),
        FirebaseNotificationTrigger(message),
      )
      val sent = message.sentTime.takeIf { it > 0 } ?: System.currentTimeMillis()
      return ExpoNotification(request, Date(sent))
    }

    private fun buildNotification(context: Context, message: RemoteMessage): Notification {
      AlarmChannel.ensure(context)
      // expo-notifications builds it, with the alarm category's buttons and the tap that opens the alarm screen.
      val base = runBlocking {
        ExpoNotificationBuilder(
          context,
          expoNotification(message),
          SharedPreferencesNotificationCategoriesStore(context),
        ).build()
      }
      val builder = Notification.Builder.recoverBuilder(context, base)
        .setCategory(Notification.CATEGORY_ALARM)
        .setFullScreenIntent(fullScreenIntent(context), true)
        .setDeleteIntent(stopIntent(context))
        .setOngoing(true)
        .setAutoCancel(false)
        .setVisibility(Notification.VISIBILITY_PUBLIC)
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) builder.setChannelId(AlarmIds.RING_CHANNEL)
      return builder.build()
    }

    // Opens the app, which then opens the alarm screen (`takeLaunchedAlarm`). With the phone locked Android starts
    // it at once and wakes the screen; while the phone is in use it shows the notification at the top instead.
    private fun fullScreenIntent(context: Context): PendingIntent {
      val launch = context.packageManager.getLaunchIntentForPackage(context.packageName)
        ?: Intent().setPackage(context.packageName)
      launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      launch.putExtra(AlarmIds.EXTRA_LOCK_SCREEN, true)
      return PendingIntent.getActivity(
        context,
        REQUEST_FULL_SCREEN,
        launch,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
      )
    }

    private fun stopIntent(context: Context): PendingIntent = PendingIntent.getBroadcast(
      context,
      REQUEST_STOP,
      Intent(context, AlarmStopReceiver::class.java),
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
  }
}
