package com.sadiq.qiyam;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;

import androidx.core.app.NotificationCompat;

/**
 * While Qiyam is reciting, this keeps the app running with the screen locked, so Radio rolls on to the next surah and
 * the focus list keeps repeating until you stop it. It shows a small "Qiyam is reciting" notification.
 */
public class PlayService extends Service {
    /** Told when a call or an alarm takes the sound ("lost"), lowers it briefly ("duck"), or gives it back ("gain"). */
    public interface FocusListener { void onFocus(String state); }

    public static volatile FocusListener focusListener;
    public static volatile boolean active;
    private AudioManager am;
    private AudioFocusRequest focusReq;
    static final String CH = "qiyam-playback";
    static final int NID = 72;
    private PowerManager.WakeLock wl;

    public static void set(Context c, boolean on, String title) {
        try {
            if (on) {
                Intent i = new Intent(c, PlayService.class).putExtra("title", title);
                if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(i); else c.startService(i);
            } else if (active) {
                c.stopService(new Intent(c, PlayService.class));
            }
        } catch (Exception ignored) {
            // Android refuses to start it from the background; it will start the next time you press play.
        }
    }

    @Override public IBinder onBind(Intent i) { return null; }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String title = intent != null && intent.getStringExtra("title") != null ? intent.getStringExtra("title") : "Recitation continues with the screen locked";
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
            if (nm.getNotificationChannel(CH) == null) {
                NotificationChannel ch = new NotificationChannel(CH, "Recitation", NotificationManager.IMPORTANCE_LOW);
                ch.setDescription("Shown while Qiyam keeps reciting with the screen locked");
                ch.setShowBadge(false);
                nm.createNotificationChannel(ch);
            }
        }
        Notification n = new NotificationCompat.Builder(this, CH)
            .setSmallIcon(R.drawable.ic_stat_qiyam).setContentTitle("Qiyam is reciting").setContentText(title)
            .setOngoing(true).setOnlyAlertOnce(true).setCategory(NotificationCompat.CATEGORY_SERVICE)
            .setContentIntent(DownloadService.openApp(this)).build();
        try {
            if (Build.VERSION.SDK_INT >= 29) startForeground(NID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
            else startForeground(NID, n);
        } catch (Exception e) {
            stopSelf();
            return START_NOT_STICKY;
        }
        active = true;
        if (wl == null) {
            try {
                PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE);
                wl = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "qiyam:recite");
                wl.acquire(10 * 60 * 60 * 1000L);
            } catch (Exception ignored) {}
        }
        requestFocus();
        MainActivity.keepWebAlive();
        return START_NOT_STICKY;
    }

    /**
     * Registers Qiyam with Android as a media player. Android then tells it the moment a phone call (incoming or
     * outgoing) or an alarm needs the sound, and again when that is over, so the recitation pauses and carries on.
     */
    private void requestFocus() {
        try {
            if (am == null) am = (AudioManager) getSystemService(AUDIO_SERVICE);
            if (focusReq == null) {
                AudioAttributes attrs = new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build();
                focusReq = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN)
                    .setAudioAttributes(attrs).setAcceptsDelayedFocusGain(true).setWillPauseWhenDucked(false)
                    .setOnAudioFocusChangeListener(this::onFocusChange, new Handler(Looper.getMainLooper())).build();
            }
            int r = am.requestAudioFocus(focusReq);
            if (r == AudioManager.AUDIOFOCUS_REQUEST_GRANTED) emit("gain");
            else if (r == AudioManager.AUDIOFOCUS_REQUEST_DELAYED) emit("lost"); // a call is in progress: wait for it to end
        } catch (Exception ignored) {}
    }

    private void onFocusChange(int change) {
        switch (change) {
            case AudioManager.AUDIOFOCUS_GAIN: emit("gain"); break;
            case AudioManager.AUDIOFOCUS_LOSS_TRANSIENT_CAN_DUCK: emit("duck"); break;
            case AudioManager.AUDIOFOCUS_LOSS_TRANSIENT: emit("lost"); break;
            case AudioManager.AUDIOFOCUS_LOSS: emit("stolen"); break; // another app started playing for good
            default: break;
        }
    }

    private static void emit(String state) {
        FocusListener l = focusListener;
        if (l != null) l.onFocus(state);
    }

    @Override
    public void onDestroy() {
        active = false;
        try { if (am != null && focusReq != null) am.abandonAudioFocusRequest(focusReq); } catch (Exception ignored) {}
        if (wl != null && wl.isHeld()) wl.release();
        wl = null;
        super.onDestroy();
    }
}
