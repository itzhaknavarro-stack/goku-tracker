package cl.goku.tracker;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.VibrationEffect;
import android.os.Vibrator;

import androidx.core.app.NotificationCompat;

/** Hace sonar la alarma (volumen de alarma, en bucle) hasta que la app la apague al terminar el quiz. */
public class AlarmService extends Service {
    static final String CHANNEL = "goku_alarm";
    static final int NOTIF_ID = 4242;
    static final long MAX_RING_MS = 20 * 60 * 1000L; // seguro: se apaga sola a los 20 min

    static volatile AlarmService instance;
    static volatile boolean ringing = false;
    static volatile boolean test = false;
    /** false en nivel «Fácil»: se puede salir, descartar la notificación y usar «atrás». */
    static volatile boolean strict = true;

    private MediaPlayer player;
    private Vibrator vibrator;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Runnable autoStop = this::stopRinging;

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (ringing) return START_NOT_STICKY; // ya está sonando
        test = intent != null && intent.getBooleanExtra("test", false);
        strict = !"easy".equals(AlarmScheduler.prefs(this).getString("level", "hard"));
        instance = this;
        ringing = true;
        startAsForeground();
        startSound();
        handler.postDelayed(autoStop, MAX_RING_MS);
        if (strict) handler.postDelayed(repost, 15000);
        return START_NOT_STICKY;
    }

    private void startAsForeground() {
        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel ch = new NotificationChannel(CHANNEL, "Alarma del desafío", NotificationManager.IMPORTANCE_HIGH);
            ch.setSound(null, null);
            ch.enableVibration(false);
            ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            nm.createNotificationChannel(ch);
        }
        Notification n = buildNotification();
        if (Build.VERSION.SDK_INT >= 29) {
            startForeground(NOTIF_ID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
        } else {
            startForeground(NOTIF_ID, n);
        }
    }

    private Notification buildNotification() {
        Intent open = new Intent(this, MainActivity.class)
                .setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP)
                .putExtra("ringing", true).putExtra("test", test);
        PendingIntent pi = PendingIntent.getActivity(this, 10, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        return new NotificationCompat.Builder(this, CHANNEL)
                .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
                .setContentTitle(test ? "⏰ Prueba de alarma" : "⏰ ¡Hora del desafío!")
                .setContentText("Toca para responder las preguntas y apagar la alarma")
                .setCategory(NotificationCompat.CATEGORY_ALARM)
                .setPriority(NotificationCompat.PRIORITY_MAX)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setOngoing(strict)
                .setContentIntent(pi)
                .setFullScreenIntent(pi, true)
                .build();
    }

    /** Si alguien descarta la notificación, vuelve a aparecer (y vuelve a abrir el desafío si el teléfono está bloqueado). */
    private final Runnable repost = new Runnable() {
        @Override public void run() {
            if (!ringing) return;
            try {
                NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
                nm.notify(NOTIF_ID, buildNotification());
            } catch (Exception ignored) { }
            handler.postDelayed(this, 15000);
        }
    };

    private void startSound() {
        try { // sube el volumen de alarma si estaba muy bajo
            android.media.AudioManager am = (android.media.AudioManager) getSystemService(Context.AUDIO_SERVICE);
            int max = am.getStreamMaxVolume(android.media.AudioManager.STREAM_ALARM);
            int min = Math.max(1, Math.round(max * 0.7f));
            if (am.getStreamVolume(android.media.AudioManager.STREAM_ALARM) < min) am.setStreamVolume(android.media.AudioManager.STREAM_ALARM, min, 0);
        } catch (Exception ignored) { }
        try {
            Uri uri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM);
            if (uri == null) uri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE);
            AudioAttributes aa = new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_ALARM)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build();
            player = new MediaPlayer();
            player.setAudioAttributes(aa);
            player.setWakeMode(this, android.os.PowerManager.PARTIAL_WAKE_LOCK);
            player.setDataSource(this, uri);
            player.setLooping(true);
            player.prepare();
            player.start();
        } catch (Exception e) {
            player = null;
        }
        try {
            vibrator = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
            if (vibrator != null && vibrator.hasVibrator() && Build.VERSION.SDK_INT >= 26) {
                AudioAttributes aa = new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM)
                        .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build();
                vibrator.vibrate(VibrationEffect.createWaveform(new long[]{0, 800, 700}, 0), aa);
            }
        } catch (Exception ignored) { }
    }

    /** Baja el volumen mientras se responde el quiz (sin apagar la alarma). */
    void setQuiet(boolean quiet) {
        try { if (player != null) player.setVolume(quiet ? 0.3f : 1f, quiet ? 0.3f : 1f); } catch (Exception ignored) { }
        try { if (vibrator != null && quiet) vibrator.cancel(); } catch (Exception ignored) { }
    }

    void stopRinging() {
        handler.removeCallbacks(autoStop);
        handler.removeCallbacks(repost);
        ringing = false;
        test = false;
        instance = null;
        try { if (player != null) { player.stop(); player.release(); } } catch (Exception ignored) { }
        player = null;
        try { if (vibrator != null) vibrator.cancel(); } catch (Exception ignored) { }
        stopForeground(true);
        stopSelf();
    }

    @Override
    public void onDestroy() {
        if (ringing) {
            handler.removeCallbacks(autoStop);
            handler.removeCallbacks(repost);
            try { if (player != null) { player.stop(); player.release(); } } catch (Exception ignored) { }
            try { if (vibrator != null) vibrator.cancel(); } catch (Exception ignored) { }
            ringing = false; test = false; instance = null;
        }
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) { return null; }
}
