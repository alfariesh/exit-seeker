package com.exitapp.alarm

import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.Context
import android.media.AudioAttributes
import android.os.Build
import com.google.firebase.messaging.RemoteMessage
import org.json.JSONObject

internal object AlarmIds {
  // The channel the backend names for an alarm-level push (api/src/config/constants.ts). expo-notifications shows
  // such a push on it when the full-screen alarm cannot start (the baseline, Phase 4.2).
  const val ALARM_CHANNEL = "exit_alarm_v1"

  // The full-screen alarm's channel. It has no sound of its own: the ringer plays the tone and the speech, so the
  // two never overlap and both stop together. A channel's sound cannot change once created, hence a new id.
  const val RING_CHANNEL = "exit_alarm_ring_v1"
  const val CATEGORY = "exit_alarm"
  const val NOTIFICATION_ID = 0x45584954

  // Marks the intent a full-screen alarm starts the app with; only then may the app show over the lock screen.
  const val EXTRA_LOCK_SCREEN = "com.exitapp.alarm.LOCK_SCREEN"
  const val PREFERENCES = "exit-alarm"
  const val PREF_SOUND = "sound"
  const val PREF_VOICE = "voice"
}

/** The alarm that is ringing (or rang last) on this phone, read from the push data. */
internal data class AlarmPayload(
  val identifier: String,
  val eventId: String,
  val title: String,
  val message: String,
  val body: String,
  val speech: String?,
) {
  fun toMap(ringing: Boolean): Map<String, Any?> = mapOf(
    "identifier" to identifier,
    "eventId" to eventId,
    "title" to title,
    "message" to message,
    "body" to body,
    "ringing" to ringing,
  )

  companion object {
    /** The same identifier expo-notifications gives a push, so both describe one notification. */
    fun identifierOf(message: RemoteMessage): String =
      message.data["tag"] ?: message.messageId ?: "alarm-${System.currentTimeMillis()}"

    fun from(message: RemoteMessage): AlarmPayload {
      val body = message.data["body"] ?: "{}"
      val json = runCatching { JSONObject(body) }.getOrNull()
      val identifier = identifierOf(message)
      return AlarmPayload(
        identifier = identifier,
        eventId = json?.optString("eventId")?.takeIf { it.isNotEmpty() } ?: identifier,
        title = message.data["title"] ?: "",
        message = message.data["message"] ?: "",
        body = body,
        speech = json?.optString("speech")?.takeIf { it.isNotBlank() },
      )
    }
  }
}

/** Process-wide: the services, the module and the activity listener all live in the app's one process. */
internal object AlarmState {
  @Volatile var current: AlarmPayload? = null
  @Volatile var ringing: Boolean = false

  // Set when the full-screen alarm started the app over the lock screen; the app takes it once and opens the
  // alarm screen. A deep link would be lost on a cold start (React is not up when the intent arrives).
  @Volatile var launchedForAlarm: Boolean = false
}

internal object AlarmPreferences {
  fun sound(context: Context) =
    context.getSharedPreferences(AlarmIds.PREFERENCES, Context.MODE_PRIVATE).getBoolean(AlarmIds.PREF_SOUND, true)

  fun voice(context: Context) =
    context.getSharedPreferences(AlarmIds.PREFERENCES, Context.MODE_PRIVATE).getBoolean(AlarmIds.PREF_VOICE, true)

  fun set(context: Context, sound: Boolean, voice: Boolean) {
    context.getSharedPreferences(AlarmIds.PREFERENCES, Context.MODE_PRIVATE).edit()
      .putBoolean(AlarmIds.PREF_SOUND, sound)
      .putBoolean(AlarmIds.PREF_VOICE, voice)
      .apply()
  }
}

internal object AlarmChannel {
  val VIBRATION = longArrayOf(0, 700, 300, 700, 300, 700)

  /** Creates the ring channel once. Android keeps the user's changes to it; creating it again changes nothing. */
  fun ensure(context: Context) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    val manager = context.getSystemService(NotificationManager::class.java)
    if (manager.getNotificationChannel(AlarmIds.RING_CHANNEL) != null) return
    val channel = NotificationChannel(
      AlarmIds.RING_CHANNEL,
      context.getString(R.string.exit_alarm_ring_channel_name),
      NotificationManager.IMPORTANCE_HIGH,
    ).apply {
      description = context.getString(R.string.exit_alarm_ring_channel_description)
      setSound(null, null as AudioAttributes?)
      enableVibration(true)
      vibrationPattern = VIBRATION
      lockscreenVisibility = android.app.Notification.VISIBILITY_PUBLIC
      // Ignored for an app (D-042); the health check sends the user to the switch.
      setBypassDnd(true)
    }
    manager.createNotificationChannel(channel)
  }
}
