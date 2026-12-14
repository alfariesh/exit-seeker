package com.exitapp.alarm

import android.app.KeyguardManager
import android.content.Context
import android.os.Build
import android.os.Bundle
import com.google.firebase.messaging.RemoteMessage
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/** The app's side of the full-screen alarm (`src/features/alarms/data-access/native-alarm.ts`). */
class ExitAlarmModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("ExitAlarm")

    // Creates the ring channel, so the health check and the phone settings know it before the first alarm.
    Function("setup") {
      AlarmChannel.ensure(context)
    }

    // Rings an alarm the app already holds: a push that arrived with Exit on screen, or the local test. It takes
    // the same path as a push, so the notification, its buttons and the sound are the same.
    Function("ring") { identifier: String, title: String, message: String, body: String ->
      val data = Bundle().apply {
        putString("google.message_id", identifier)
        putString("title", title)
        putString("message", message)
        putString("body", body)
        putString("channelId", AlarmIds.ALARM_CHANNEL)
        putString("categoryId", AlarmIds.CATEGORY)
      }
      AlarmRingService.start(context, RemoteMessage(data))
    }

    Function("stop") {
      AlarmRingService.stop(context)
    }

    // The alarm the full-screen intent opened the app for, which the alarm screen may not have yet.
    Function("current") {
      AlarmState.current?.toMap(AlarmState.ringing)
    }

    // The alarm to open now because the full-screen alarm just started the app over the lock screen; once.
    Function("takeLaunchedAlarm") {
      if (!AlarmState.launchedForAlarm) return@Function null
      AlarmState.launchedForAlarm = false
      AlarmState.current?.toMap(AlarmState.ringing)
    }

    AsyncFunction("releaseLockScreen") {
      LockScreen.release()
    }.runOnQueue(Queues.MAIN)

    // Before selling from an alarm shown over the lock screen, the owner unlocks the phone.
    AsyncFunction("unlock") { promise: Promise ->
      val activity = appContext.currentActivity
      val keyguard = context.getSystemService(KeyguardManager::class.java)
      if (activity == null || !keyguard.isKeyguardLocked) {
        promise.resolve(true)
      } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        keyguard.requestDismissKeyguard(activity, object : KeyguardManager.KeyguardDismissCallback() {
          override fun onDismissSucceeded() = promise.resolve(true)
          override fun onDismissCancelled() = promise.resolve(false)
          override fun onDismissError() = promise.resolve(false)
        })
      } else {
        promise.resolve(false)
      }
    }.runOnQueue(Queues.MAIN)

    // Settings → Sound and voice, kept where the ringer can read it with no JavaScript running.
    Function("setPreferences") { sound: Boolean, voice: Boolean ->
      AlarmPreferences.set(context, sound, voice)
    }

    Function("deliveryHealth") {
      DeliveryHealth.read(context)
    }

    AsyncFunction("openSettings") { target: String, channelId: String? ->
      DeliveryHealth.openSettings(context, appContext.currentActivity, target, channelId)
    }.runOnQueue(Queues.MAIN)
  }
}
