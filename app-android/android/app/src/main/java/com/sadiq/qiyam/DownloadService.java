package com.sadiq.qiyam;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;

import androidx.core.app.NotificationCompat;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Saves a list of files into Internal storage/Qiyam. Files already there are skipped (no data is spent on them),
 * each file gets four attempts, the download waits for signal instead of failing, and it carries on with the screen off.
 */
public class DownloadService extends Service {
    public interface Listener { void onProgress(JSONObject o); }

    public static volatile Listener listener;
    public static volatile JSONObject last;
    static final String CH = "qiyam-downloads";
    static final int NID = 71;

    private volatile boolean stop, userStop;
    private volatile Thread worker;
    private String id = "";
    private final AtomicInteger have = new AtomicInteger(), fail = new AtomicInteger();
    private int total;
    private volatile String error = "";
    private long lastEmit, lastNotif;

    public static void start(Context c, String id, File list) {
        Intent i = new Intent(c, DownloadService.class).putExtra("id", id).putExtra("list", list.getAbsolutePath());
        if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(i); else c.startService(i);
    }

    public static void stop(Context c) {
        c.startService(new Intent(c, DownloadService.class).setAction("stop"));
    }

    @Override public IBinder onBind(Intent i) { return null; }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && "stop".equals(intent.getAction())) {
            stop = true;
            userStop = true;
            if (worker == null) stopSelf();
            return START_NOT_STICKY;
        }
        foreground("Preparing your download…", 0, 0);
        if (worker != null || intent == null) return START_NOT_STICKY;
        id = intent.getStringExtra("id");
        final String listPath = intent.getStringExtra("list");
        worker = new Thread(() -> run(listPath), "qiyam-download");
        worker.start();
        return START_NOT_STICKY;
    }

    private void run(String listPath) {
        PowerManager.WakeLock wl = null;
        try {
            PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE);
            wl = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "qiyam:download");
            wl.acquire(12 * 60 * 60 * 1000L);
        } catch (Exception ignored) {}
        try {
            JSONArray arr = new JSONArray(new String(Files.readAllBytes(new File(listPath).toPath()), StandardCharsets.UTF_8));
            final List<String> todo = new ArrayList<>();
            for (int i = 0; i < arr.length(); i++) {
                String u = arr.getString(i);
                if (Store.has(u)) have.incrementAndGet(); else todo.add(u);
            }
            total = arr.length();
            if (!Store.granted(this)) {
                error = "storage";
            } else {
                Store.ensure();
                emit(true);
                final AtomicInteger next = new AtomicInteger();
                Thread[] t = new Thread[4];
                for (int k = 0; k < t.length; k++) {
                    t[k] = new Thread(() -> {
                        int i;
                        while (!stop && (i = next.getAndIncrement()) < todo.size()) one(todo.get(i));
                    });
                    t[k].start();
                }
                for (Thread x : t) x.join();
            }
        } catch (Exception e) {
            if (error.isEmpty()) error = String.valueOf(e.getMessage());
        } finally {
            if (wl != null && wl.isHeld()) wl.release();
            worker = null;
            emit(false);
            if (Build.VERSION.SDK_INT >= 24) stopForeground(STOP_FOREGROUND_REMOVE); else stopForeground(true);
            done();
            stopSelf();
        }
    }

    private void one(String url) {
        File f = Store.fileFor(url);
        if (f == null) { fail.incrementAndGet(); return; }
        for (int k = 0; k < 4 && !stop; k++) {
            int waited = 0;
            while (!stop && !Net.online(this) && waited < 30 * 60) { sleep(2000); waited += 2; } // wait for signal, up to 30 minutes
            try {
                Net.fetchTo(url, f, null);
                have.incrementAndGet();
                emit(true);
                return;
            } catch (Net.FullException e) {
                error = "full";
                stop = true;
                return;
            } catch (Exception e) {
                sleep(1500L * (k + 1));
            }
        }
        if (!stop) fail.incrementAndGet();
        emit(true);
    }

    private static void sleep(long ms) {
        try { Thread.sleep(ms); } catch (InterruptedException ignored) {}
    }

    private synchronized void emit(boolean running) {
        long now = System.currentTimeMillis();
        if (running && now - lastEmit < 400) return;
        lastEmit = now;
        try {
            JSONObject o = new JSONObject();
            o.put("id", id);
            o.put("running", running);
            o.put("have", have.get());
            o.put("total", total);
            o.put("fail", fail.get());
            o.put("stopped", userStop);
            o.put("error", error);
            last = o;
            Listener l = listener;
            if (l != null) l.onProgress(o);
        } catch (Exception ignored) {}
        if (running && now - lastNotif > 1500) {
            lastNotif = now;
            foreground(String.format("Saving for offline use: %,d of %,d files", have.get(), total), have.get(), total);
        }
    }

    private void done() {
        try {
            NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
            String text = error.equals("full") ? "Your phone is out of space. Free some up, then tap Continue download."
                : userStop ? String.format("Stopped at %,d of %,d files.", have.get(), total)
                : fail.get() > 0 ? String.format("%,d files could not be saved. Open Qiyam to try them again.", fail.get())
                : "Everything is saved on your phone.";
            Notification n = new NotificationCompat.Builder(this, channel(this))
                .setSmallIcon(R.drawable.ic_stat_qiyam).setContentTitle("Qiyam downloads").setContentText(text)
                .setContentIntent(openApp(this)).setAutoCancel(true).build();
            nm.notify(NID + 1, n);
        } catch (Exception ignored) {}
    }

    static String channel(Context c) {
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationManager nm = (NotificationManager) c.getSystemService(NOTIFICATION_SERVICE);
            if (nm.getNotificationChannel(CH) == null) {
                NotificationChannel ch = new NotificationChannel(CH, "Downloads", NotificationManager.IMPORTANCE_LOW);
                ch.setDescription("Progress while Qiyam saves recitations and the Mushaf to your phone");
                nm.createNotificationChannel(ch);
            }
        }
        return CH;
    }

    static PendingIntent openApp(Context c) {
        Intent i = new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(c, 0, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    private void foreground(String text, int have, int total) {
        Notification n = new NotificationCompat.Builder(this, channel(this))
            .setSmallIcon(R.drawable.ic_stat_qiyam).setContentTitle("Qiyam").setContentText(text)
            .setOnlyAlertOnce(true).setOngoing(true).setProgress(Math.max(total, 0), Math.max(have, 0), total == 0)
            .setContentIntent(openApp(this)).build();
        try {
            if (Build.VERSION.SDK_INT >= 29) startForeground(NID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC);
            else startForeground(NID, n);
        } catch (Exception e) {
            ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).notify(NID, n);
        }
    }

    @Override
    public void onTimeout(int startId, int fgsType) { // Android 15 limits background data transfers; stop cleanly, the app resumes later
        stop = true;
    }
}
