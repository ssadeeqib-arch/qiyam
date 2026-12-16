package com.sadiq.qiyam;

import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.content.pm.PackageInstaller;
import android.content.pm.PackageManager;
import android.os.Build;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileInputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.HashMap;
import java.util.Map;

/**
 * Updates the app itself without asking (Android 12 and later allow an app to update itself silently when it
 * declares UPDATE_PACKAGES_WITHOUT_USER_ACTION). A new build is downloaded quietly; it is installed when Qiyam goes
 * to the background with nothing playing or downloading, so the next time it is opened it is already up to date.
 * If Android still wants a confirmation, the "tap to install" bar is shown instead.
 */
public final class SelfUpdater {
    static final String API = "https://api.github.com/repos/ssadeeqib-arch/qiyam/releases/latest";
    static final String RELEASES = "https://github.com/ssadeeqib-arch/qiyam/releases/";
    private static volatile boolean busy;

    private SelfUpdater() {}

    static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences("qiyam-self-update", Context.MODE_PRIVATE);
    }

    public static int currentCode(Context c) {
        try {
            PackageInfo p = c.getPackageManager().getPackageInfo(c.getPackageName(), 0);
            return (int) (Build.VERSION.SDK_INT >= 28 ? p.getLongVersionCode() : p.versionCode);
        } catch (Exception e) { return 0; }
    }

    /** True when this phone lets Qiyam install its own updates without a tap. */
    public static boolean silentPossible(Context c) {
        return Build.VERSION.SDK_INT >= 31 && c.getPackageManager().canRequestPackageInstalls();
    }

    /** True when an update could not be installed quietly and needs the user's tap. */
    public static boolean needsTap(Context c) {
        return prefs(c).getInt("tapFor", 0) > currentCode(c);
    }

    static File apkFile(Context c) {
        File d = new File(c.getFilesDir(), "app-update");
        d.mkdirs();
        return new File(d, "qiyam.apk");
    }

    /** Checks GitHub for a newer build and downloads it quietly. Safe to call often. */
    public static void checkAsync(final Context c) {
        if (busy) return;
        busy = true;
        new Thread(() -> {
            try { fetch(c); } catch (Exception ignored) {} finally { busy = false; }
        }, "qiyam-self-update").start();
    }

    static void fetch(Context c) throws Exception {
        // The update replaces this very app, so its own result message is lost; confirm it on the next start instead.
        if (lastNote(c).startsWith("Installing build") && prefs(c).getInt("ready", 0) <= currentCode(c)) {
            note(c, "Updated by itself to build " + currentCode(c) + " ✓");
            cleanup(c);
        }
        if (!Net.online(c)) return;
        Map<String, String> h = new HashMap<>();
        h.put("Accept", "application/vnd.github+json");
        JSONObject r = new JSONObject(Net.getText(API, h));
        String tag = r.optString("tag_name", "");
        int latest = tag.startsWith("android-") ? Integer.parseInt(tag.substring(8)) : 0;
        int cur = currentCode(c);
        if (latest <= cur) { cleanup(c); return; }
        if (prefs(c).getInt("ready", 0) == latest && apkFile(c).isFile()) return; // already downloaded
        String url = "";
        JSONArray as = r.optJSONArray("assets");
        if (as != null) for (int i = 0; i < as.length(); i++) {
            JSONObject a = as.getJSONObject(i);
            if (a.optString("name").endsWith(".apk")) url = a.optString("browser_download_url");
        }
        if (!url.startsWith(RELEASES)) return;
        File apk = apkFile(c);
        Net.fetchTo(url, apk, null);
        PackageInfo pi = c.getPackageManager().getPackageArchiveInfo(apk.getAbsolutePath(), 0);
        long code = pi == null ? 0 : (Build.VERSION.SDK_INT >= 28 ? pi.getLongVersionCode() : pi.versionCode);
        if (pi == null || !c.getPackageName().equals(pi.packageName) || code <= cur) { apk.delete(); return; }
        prefs(c).edit().putInt("ready", (int) code).apply();
    }

    static void cleanup(Context c) {
        File apk = apkFile(c);
        if (apk.exists()) apk.delete();
        prefs(c).edit().remove("ready").apply();
    }

    /** Installs a downloaded update now, if one is waiting and the phone allows it without a tap. */
    public static void installIfReady(Context c) {
        int ready = prefs(c).getInt("ready", 0);
        File apk = apkFile(c);
        if (ready <= currentCode(c) || !apk.isFile()) return;
        if (!silentPossible(c)) {
            note(c, Build.VERSION.SDK_INT < 31 ? "This Android version needs a tap for app updates" : "Qiyam is not yet allowed to install apps (Install unknown apps)");
            prefs(c).edit().putInt("tapFor", ready).apply(); return;
        }
        if (PlayService.playingNow || DownloadService.last != null && DownloadService.last.optBoolean("running")) { note(c, "Waiting: something is playing or downloading"); return; }
        try {
            PackageInstaller pi = c.getPackageManager().getPackageInstaller();
            PackageInstaller.SessionParams p = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
            p.setAppPackageName(c.getPackageName());
            p.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED);
            int id = pi.createSession(p);
            try (PackageInstaller.Session s = pi.openSession(id)) {
                try (InputStream in = new FileInputStream(apk); OutputStream out = s.openWrite("qiyam.apk", 0, apk.length())) {
                    byte[] buf = new byte[65536];
                    int n;
                    while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
                    s.fsync(out);
                }
                Intent i = new Intent(c, Result.class).setAction("com.sadiq.qiyam.INSTALL_RESULT");
                PendingIntent pend = PendingIntent.getBroadcast(c, 7, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_MUTABLE);
                s.commit(pend.getIntentSender());
            }
            note(c, "Installing build " + ready + "…");
        } catch (Exception e) {
            note(c, "Could not install by itself: " + e.getMessage());
            prefs(c).edit().putInt("tapFor", ready).apply();
        }
    }

    static void note(Context c, String m) {
        prefs(c).edit().putString("last", m).putLong("lastAt", System.currentTimeMillis()).apply();
    }

    public static String lastNote(Context c) { return prefs(c).getString("last", ""); }

    /** Hears back from Android. If it wants a confirmation after all, the app shows the "tap to install" bar instead. */
    public static class Result extends BroadcastReceiver {
        @Override
        public void onReceive(Context c, Intent intent) {
            int status = intent.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
            String msg = intent.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE);
            if (status == PackageInstaller.STATUS_SUCCESS) { note(c, "Updated by itself ✓"); cleanup(c); return; }
            note(c, status == PackageInstaller.STATUS_PENDING_USER_ACTION ? "Android asked for confirmation (" + msg + ")" : "Install failed: " + status + " " + msg);
            int ready = prefs(c).getInt("ready", 0);
            prefs(c).edit().putInt("tapFor", ready).apply();
        }
    }
}
