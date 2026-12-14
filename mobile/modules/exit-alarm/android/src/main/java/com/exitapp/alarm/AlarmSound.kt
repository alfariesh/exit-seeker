package com.exitapp.alarm

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.media.MediaPlayer
import android.media.RingtoneManager
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.VibrationAttributes
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import android.util.Log
import java.util.Locale

/**
 * The sound of a ringing alarm: the bundled tone and the spoken sentence take turns on the alarm stream until
 * [stop], while the phone vibrates. The alarm stream follows the alarm volume and plays with the ringer off.
 * Either part can be switched off in Settings; without a text-to-speech engine the tone rings on its own.
 */
internal class AlarmSound(
  private val context: Context,
  private val speech: String?,
  private val playTone: Boolean,
  speak: Boolean,
) {
  private val handler = Handler(Looper.getMainLooper())
  private val audioManager = context.getSystemService(AudioManager::class.java)
  private var player: MediaPlayer? = null
  private var tts: TextToSpeech? = null
  private var ttsReady = false
  private var focusRequest: AudioFocusRequest? = null
  private var vibrator: Vibrator? = null

  @Volatile private var stopped = false

  private val alarmAttributes = AudioAttributes.Builder()
    .setUsage(AudioAttributes.USAGE_ALARM)
    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
    .build()

  private val speechAttributes = AudioAttributes.Builder()
    .setUsage(AudioAttributes.USAGE_ALARM)
    .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
    .build()

  init {
    if (speak && speech != null) {
      tts = TextToSpeech(context) { status -> handler.post { onTtsInit(status) } }
    }
  }

  fun start() {
    requestFocus()
    vibrate()
    if (playTone) player = createPlayer()
    next()
  }

  fun stop() {
    if (stopped) return
    stopped = true
    handler.removeCallbacksAndMessages(null)
    player?.runCatching { stop() }
    player?.release()
    player = null
    tts?.runCatching {
      stop()
      shutdown()
    }
    tts = null
    vibrator?.cancel()
    focusRequest?.let { audioManager.abandonAudioFocusRequest(it) }
  }

  // One turn: the tone for a few seconds, then the sentence, then a short gap.
  private fun next() {
    if (stopped) return
    val tone = player
    if (tone == null) {
      speakThen(SILENT_TURN_MS)
      return
    }
    tone.runCatching { start() }
    handler.postDelayed({
      tone.runCatching {
        pause()
        seekTo(0)
      }
      speakThen(GAP_MS)
    }, TONE_MS)
  }

  private fun speakThen(gapMs: Long) {
    if (stopped) return
    val engine = tts
    if (engine == null || !ttsReady || speech == null) {
      handler.postDelayed(::next, gapMs)
      return
    }
    val result = engine.speak(speech, TextToSpeech.QUEUE_FLUSH, null, UTTERANCE_ID)
    if (result != TextToSpeech.SUCCESS) handler.postDelayed(::next, gapMs)
    // Otherwise the progress listener schedules the next turn when the sentence ends.
  }

  private fun onTtsInit(status: Int) {
    val engine = tts ?: return
    if (stopped || status != TextToSpeech.SUCCESS) return
    // The sentences come from the backend in English.
    val language = engine.setLanguage(Locale.US)
    if (language == TextToSpeech.LANG_MISSING_DATA || language == TextToSpeech.LANG_NOT_SUPPORTED) {
      Log.w(TAG, "No English voice on this phone; the alarm rings without speech")
      return
    }
    engine.setAudioAttributes(speechAttributes)
    engine.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
      override fun onStart(utteranceId: String?) = Unit

      override fun onDone(utteranceId: String?) {
        handler.postDelayed(::next, GAP_MS)
      }

      @Deprecated("Deprecated in Java")
      override fun onError(utteranceId: String?) {
        handler.postDelayed(::next, GAP_MS)
      }
    })
    ttsReady = true
  }

  private fun createPlayer(): MediaPlayer? {
    val rawId = context.resources.getIdentifier("alarm", "raw", context.packageName)
    val uri = if (rawId != 0) {
      Uri.parse("android.resource://${context.packageName}/$rawId")
    } else {
      RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)
    }
    return runCatching {
      MediaPlayer().apply {
        setAudioAttributes(alarmAttributes)
        setDataSource(context, uri)
        prepare()
      }
    }.onFailure { Log.w(TAG, "Alarm tone could not be prepared", it) }.getOrNull()
  }

  private fun requestFocus() {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    val request = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)
      .setAudioAttributes(alarmAttributes)
      .build()
    focusRequest = request
    audioManager.requestAudioFocus(request)
  }

  @Suppress("DEPRECATION")
  private fun vibrate() {
    val device = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      context.getSystemService(VibratorManager::class.java)?.defaultVibrator
    } else {
      context.getSystemService(Vibrator::class.java)
    }
    if (device == null || !device.hasVibrator()) return
    vibrator = device
    val effect = VibrationEffect.createWaveform(AlarmChannel.VIBRATION + longArrayOf(1500), 0)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      device.vibrate(effect, VibrationAttributes.createForUsage(VibrationAttributes.USAGE_ALARM))
    } else {
      device.vibrate(effect, alarmAttributes)
    }
  }

  private companion object {
    const val TAG = "ExitAlarm"
    const val UTTERANCE_ID = "exit-alarm"
    const val TONE_MS = 3500L
    const val GAP_MS = 700L
    const val SILENT_TURN_MS = 1500L
  }
}
