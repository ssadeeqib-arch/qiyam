package com.sadiq.qiyam;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.media.AudioPlaybackConfiguration;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.support.v4.media.MediaMetadataCompat;
import android.support.v4.media.session.MediaSessionCompat;
import android.support.v4.media.session.PlaybackStateCompat;

import androidx.core.app.NotificationCompat;

/**
 * Qiyam's player on the phone. While anything plays it:
 *  - keeps the app running with the screen locked, so Radio rolls on and the focus list keeps repeating;
 *  - shows media controls on the lock screen and in the notification shade (previous, play/pause, next),
 *    which stay for 15 minutes after a pause so you can carry on without unlocking;
 *  - registers with Android as a media player, so a phone call or an alarm pauses it and it carries on afterwards.
 */
public class PlayService extends Service {
    /** Told when a call or an alarm takes the sound ("lost"), lowers it briefly ("duck"), or gives it back ("gain"). */
    public interface FocusListener { void onFocus(String state, String why); }
    /** Told when a lock-screen or notification button is pressed: play, pause, nexttrack, previoustrack. */
    public interface ActionListener { void onAction(String action); }

    public static volatile FocusListener focusListener;
    public static volatile ActionListener actionListener;
    public static volatile boolean active;
    static volatile String title = "Qiyam", artist = "";
    static volatile boolean playingNow;
    static final String CH = "qiyam-playback";
    static final int NID = 72;
    static final long PAUSED_KEEP_MS = 15 * 60 * 1000L;

    private static volatile PlayService self;
    private AudioManager am;
    private AudioFocusRequest focusReq;
    private boolean hasFocus;
    private PowerManager.WakeLock wl;
    private MediaSessionCompat session;
    private final Handler main = new Handler(Looper.getMainLooper());
    private final Runnable stopLater = this::stopSelf;
    private Bitmap art;
    // Interruptions (calls, alarms): paused by them, and whether to carry on once they are over
    private boolean interrupted, resumable;
    private int calm;
    private long lostAt;
    private final Runnable watch = new Runnable() {
        @Override public void run() { tick(); if (active) main.postDelayed(this, 1000); }
    };

    /** Called by the screens: on = something is playing, off = paused or stopped. */
    public static void set(Context c, boolean on, String t) {
        // Already running (for example after a pause on the lock screen): switch it directly. Starting a service again
        // from the background is something Android refuses, which would leave the controls showing the wrong state.
        final PlayService s = self;
        if (s != null) { s.main.post(() -> s.apply(on ? "play" : "paused")); return; }
        try {
            if (on) {
                Intent i = new Intent(c, PlayService.class).setAction("play");
                if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(i); else c.startService(i);
            } else if (active) {
                c.startService(new Intent(c, PlayService.class).setAction("paused"));
            }
        } catch (Exception ignored) {
            // Android refuses to start it from the background; it starts the next time you press play.
        }
    }

    /** What is playing, shown on the lock screen. */
    public static void meta(String t, String a) {
        if (t != null && !t.isEmpty()) title = t;
        if (a != null) artist = a;
        PlayService s = self;
        if (s != null) s.main.post(s::refresh);
    }

    @Override public IBinder onBind(Intent i) { return null; }

    @Override
    public void onCreate() {
        super.onCreate();
        self = this;
        try { art = BitmapFactory.decodeResource(getResources(), R.mipmap.ic_launcher); } catch (Exception ignored) {}
        session = new MediaSessionCompat(this, "Qiyam");
        session.setCallback(new MediaSessionCompat.Callback() {
            @Override public void onPlay() { wakeScreens(); emitAction("play"); }
            @Override public void onPause() { wakeScreens(); emitAction("pause"); }
            @Override public void onStop() { wakeScreens(); emitAction("pause"); }
            @Override public void onSkipToNext() { wakeScreens(); emitAction("nexttrack"); }
            @Override public void onSkipToPrevious() { wakeScreens(); emitAction("previoustrack"); }
        });
        session.setSessionActivity(DownloadService.openApp(this));
        session.setActive(true);
        am = (AudioManager) getSystemService(AUDIO_SERVICE);
        main.postDelayed(watch, 1000);
    }

    /** Is the phone ringing, in a call, or sounding an alarm right now? (No permission needed.) */
    private String busyWith() {
        try {
            int m = am.getMode();
            if (m == AudioManager.MODE_RINGTONE) return "phone ringing";
            if (m == AudioManager.MODE_IN_CALL) return "phone call";
            if (m == AudioManager.MODE_IN_COMMUNICATION) return "call";
            if (Build.VERSION.SDK_INT >= 33 && m == AudioManager.MODE_CALL_SCREENING) return "call screening";
            for (AudioPlaybackConfiguration c : am.getActivePlaybackConfigurations()) {
                int u = c.getAudioAttributes().getUsage();
                if (u == AudioAttributes.USAGE_ALARM) return "alarm";
                if (u == AudioAttributes.USAGE_NOTIFICATION_RINGTONE) return "phone ringing";
                if (u == AudioAttributes.USAGE_VOICE_COMMUNICATION || u == AudioAttributes.USAGE_VOICE_COMMUNICATION_SIGNALLING) return "call";
            }
        } catch (Exception ignored) {}
        return null;
    }

    /**
     * Checked every second. Pauses the recitation as soon as a call or an alarm starts, even when Android does not
     * say so, and carries on two seconds after it is over (also when Android never hands the sound back).
     */
    private void tick() {
        if (am == null) return;
        String busy = busyWith();
        if (!interrupted) {
            if (playingNow && busy != null) {
                interrupted = true; resumable = true; lostAt = System.currentTimeMillis(); calm = 0;
                emitFocus("lost", busy);
            }
            return;
        }
        if (busy != null) { calm = 0; return; }
        if (++calm < 2) return;
        interrupted = false;
        if (resumable && System.currentTimeMillis() - lostAt < 3 * 60 * 60 * 1000L) {
            hasFocus = false;
            requestFocus();
            emitFocus("gain", "over");
        }
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String act = intent == null || intent.getAction() == null ? "play" : intent.getAction();
        apply(act);
        if (!active) { stopSelf(); return START_NOT_STICKY; }
        return START_NOT_STICKY;
    }

    void apply(String act) {
        switch (act) {
            case "btn-prev": wakeScreens(); emitAction("previoustrack"); break;
            case "btn-next": wakeScreens(); emitAction("nexttrack"); break;
            case "btn-toggle": wakeScreens(); emitAction(playingNow ? "pause" : "play"); break;
            case "paused":
                playingNow = false;
                abandonFocus();
                main.removeCallbacks(stopLater);
                main.postDelayed(stopLater, PAUSED_KEEP_MS);  // controls stay a while after a pause, then go away
                break;
            default: // "play"
                playingNow = true;
                main.removeCallbacks(stopLater);
                requestFocus();
                // You pressed play yourself: any earlier interruption is over, as far as Qiyam is concerned.
                if (hasFocus && busyWith() == null) { interrupted = false; emitFocus("gain", "you pressed play"); }
                break;
        }
        if (!showForeground()) { active = false; return; }
        active = true;
        if (wl == null) {
            try {
                PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE);
                wl = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "qiyam:recite");
                wl.acquire(10 * 60 * 60 * 1000L);
            } catch (Exception ignored) {}
        }
        MainActivity.keepWebAlive();
    }

    /** Makes sure the screens are awake before a lock-screen button reaches them. */
    private static void wakeScreens() { MainActivity.keepWebAlive(); }

    private PendingIntent button(String action, int code) {
        return PendingIntent.getService(this, code, new Intent(this, PlayService.class).setAction(action),
            PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    private Notification build() {
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
            if (nm.getNotificationChannel(CH) == null) {
                NotificationChannel ch = new NotificationChannel(CH, "Recitation", NotificationManager.IMPORTANCE_LOW);
                ch.setDescription("Controls for Qiyam's recitation, also on the lock screen");
                ch.setShowBadge(false);
                ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
                nm.createNotificationChannel(ch);
            }
        }
        return new NotificationCompat.Builder(this, CH)
            .setSmallIcon(R.drawable.ic_stat_qiyam).setLargeIcon(art)
            .setContentTitle(title).setContentText(artist.isEmpty() ? "Qiyam" : artist)
            .setOngoing(playingNow).setOnlyAlertOnce(true).setShowWhen(false)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC).setCategory(NotificationCompat.CATEGORY_TRANSPORT)
            .setContentIntent(DownloadService.openApp(this))
            .addAction(android.R.drawable.ic_media_previous, "Previous", button("btn-prev", 1))
            .addAction(playingNow ? android.R.drawable.ic_media_pause : android.R.drawable.ic_media_play,
                playingNow ? "Pause" : "Play", button("btn-toggle", 2))
            .addAction(android.R.drawable.ic_media_next, "Next", button("btn-next", 3))
            .setStyle(new androidx.media.app.NotificationCompat.MediaStyle()
                .setMediaSession(session.getSessionToken()).setShowActionsInCompactView(0, 1, 2))
            .build();
    }

    private void updateSession() {
        session.setMetadata(new MediaMetadataCompat.Builder()
            .putString(MediaMetadataCompat.METADATA_KEY_TITLE, title)
            .putString(MediaMetadataCompat.METADATA_KEY_DISPLAY_TITLE, title)
            .putString(MediaMetadataCompat.METADATA_KEY_ARTIST, artist)
            .putString(MediaMetadataCompat.METADATA_KEY_ALBUM, "Qiyam")
            .putBitmap(MediaMetadataCompat.METADATA_KEY_ART, art)
            .putLong(MediaMetadataCompat.METADATA_KEY_DURATION, -1)
            .build());
        session.setPlaybackState(new PlaybackStateCompat.Builder()
            .setActions(PlaybackStateCompat.ACTION_PLAY | PlaybackStateCompat.ACTION_PAUSE | PlaybackStateCompat.ACTION_PLAY_PAUSE
                | PlaybackStateCompat.ACTION_SKIP_TO_NEXT | PlaybackStateCompat.ACTION_SKIP_TO_PREVIOUS | PlaybackStateCompat.ACTION_STOP)
            .setState(playingNow ? PlaybackStateCompat.STATE_PLAYING : PlaybackStateCompat.STATE_PAUSED,
                PlaybackStateCompat.PLAYBACK_POSITION_UNKNOWN, playingNow ? 1f : 0f)
            .build());
    }

    private boolean showForeground() {
        updateSession();
        Notification n = build();
        try {
            if (Build.VERSION.SDK_INT >= 29) startForeground(NID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
            else startForeground(NID, n);
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    private void refresh() {
        if (!active) return;
        updateSession();
        try { ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).notify(NID, build()); } catch (Exception ignored) {}
    }

    private static void emitAction(String a) {
        ActionListener l = actionListener;
        if (l != null) l.onAction(a);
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
                    .setOnAudioFocusChangeListener(this::onFocusChange, main).build();
            }
            if (hasFocus) return;
            int r = am.requestAudioFocus(focusReq);
            hasFocus = r == AudioManager.AUDIOFOCUS_REQUEST_GRANTED;
            if (r == AudioManager.AUDIOFOCUS_REQUEST_DELAYED) { // a call is in progress: wait for it to end
                interrupted = true; resumable = true; lostAt = System.currentTimeMillis(); calm = 0;
                emitFocus("lost", "call in progress");
            }
        } catch (Exception ignored) {}
    }

    private void abandonFocus() {
        try { if (am != null && focusReq != null) am.abandonAudioFocusRequest(focusReq); } catch (Exception ignored) {}
        hasFocus = false;
    }

    private void onFocusChange(int change) {
        String busy = busyWith();
        switch (change) {
            case AudioManager.AUDIOFOCUS_GAIN:
                hasFocus = true;
                if (busy == null) { interrupted = false; emitFocus("gain", "sound returned"); }
                break;
            case AudioManager.AUDIOFOCUS_LOSS_TRANSIENT_CAN_DUCK:
                if (busy != null) { interrupted = true; resumable = true; lostAt = System.currentTimeMillis(); calm = 0; emitFocus("lost", busy); }
                else emitFocus("duck", null);
                break;
            case AudioManager.AUDIOFOCUS_LOSS_TRANSIENT:
                interrupted = true; resumable = true; lostAt = System.currentTimeMillis(); calm = 0;
                emitFocus("lost", busy != null ? busy : "another app");
                break;
            case AudioManager.AUDIOFOCUS_LOSS:
                hasFocus = false;
                // A call or an alarm: carry on once it is over. Another music or video app: stay paused.
                interrupted = true; resumable = busy != null; lostAt = System.currentTimeMillis(); calm = 0;
                emitFocus(busy != null ? "lost" : "stolen", busy != null ? busy : "another app is playing");
                break;
            default: break;
        }
    }

    private static void emitFocus(String state, String why) {
        FocusListener l = focusListener;
        if (l != null) l.onFocus(state, why);
    }

    /** Qiyam was closed (swiped away): the recitation ends with it, so the lock-screen controls go too. */
    @Override
    public void onTaskRemoved(Intent rootIntent) {
        closeNow();
        super.onTaskRemoved(rootIntent);
    }

    void closeNow() {
        main.removeCallbacks(stopLater);
        playingNow = false;
        try { session.setActive(false); } catch (Exception ignored) {}
        if (Build.VERSION.SDK_INT >= 24) stopForeground(STOP_FOREGROUND_REMOVE); else stopForeground(true);
        stopSelf();
    }

    /** Stops the player and removes its controls (used when the app's screens are closed). */
    public static void close(Context c) {
        PlayService s = self;
        if (s != null) s.main.post(s::closeNow);
        else { try { c.stopService(new Intent(c, PlayService.class)); } catch (Exception ignored) {} }
    }

    @Override
    public void onDestroy() {
        active = false;
        playingNow = false;
        self = null;
        main.removeCallbacks(stopLater);
        main.removeCallbacks(watch);
        abandonFocus();
        try { session.setActive(false); session.release(); } catch (Exception ignored) {}
        if (wl != null && wl.isHeld()) wl.release();
        wl = null;
        super.onDestroy();
    }
}
