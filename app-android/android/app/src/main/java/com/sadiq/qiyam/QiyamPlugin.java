package com.sadiq.qiyam;

import android.Manifest;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.os.PowerManager;
import android.provider.Settings;

import androidx.core.app.ActivityCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.FileProvider;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/** What the Qiyam screens can ask of the phone. Available in the app as Capacitor.Plugins.Qiyam. */
@CapacitorPlugin(name = "Qiyam")
public class QiyamPlugin extends Plugin {
    static final String REPO_API = "https://api.github.com/repos/ssadeeqib-arch/qiyam/releases/latest";

    @Override
    public void load() {
        DownloadService.listener = o -> {
            try { notifyListeners("dl", JSObject.fromJSONObject(o), true); } catch (Exception ignored) {}
        };
        PlayService.actionListener = a -> {
            JSObject o = new JSObject();
            o.put("action", a);
            notifyListeners("mediaAction", o, false);
        };
        PlayService.focusListener = (st, why) -> {
            JSObject o = new JSObject();
            o.put("state", st);
            if (why != null) o.put("why", why);
            notifyListeners("focus", o, true);
        };
        WebUpdater.listener = v -> {
            JSObject o = new JSObject();
            o.put("v", v);
            notifyListeners("web", o, true);
        };
    }

    private Context ctx() { return getContext(); }

    private int appCode() {
        try {
            PackageInfo p = ctx().getPackageManager().getPackageInfo(ctx().getPackageName(), 0);
            return (int) (Build.VERSION.SDK_INT >= 28 ? p.getLongVersionCode() : p.versionCode);
        } catch (Exception e) { return 0; }
    }

    private String appName() {
        try { return ctx().getPackageManager().getPackageInfo(ctx().getPackageName(), 0).versionName; } catch (Exception e) { return ""; }
    }

    private boolean batteryFree() {
        try {
            PowerManager pm = (PowerManager) ctx().getSystemService(Context.POWER_SERVICE);
            return pm.isIgnoringBatteryOptimizations(ctx().getPackageName());
        } catch (Exception e) { return false; }
    }

    @PluginMethod
    public void info(PluginCall call) {
        JSObject o = new JSObject();
        boolean g = Store.granted(ctx());
        if (g) Store.ensure();
        o.put("storage", g);
        o.put("folder", "Internal storage/Qiyam");
        o.put("path", Store.root().getAbsolutePath());
        o.put("notifications", NotificationManagerCompat.from(ctx()).areNotificationsEnabled());
        o.put("battery", batteryFree());
        o.put("appCode", appCode());
        o.put("appName", appName());
        o.put("webVersion", WebUpdater.currentVersion(ctx()));
        o.put("webReady", WebUpdater.readyVersion);
        o.put("installAllowed", Build.VERSION.SDK_INT < 26 || ctx().getPackageManager().canRequestPackageInstalls());
        o.put("selfUpdate", SelfUpdater.silentPossible(ctx()));
        o.put("selfNote", SelfUpdater.lastNote(ctx()));
        call.resolve(o);
    }

    @PluginMethod
    public void stats(PluginCall call) {
        getBridge().execute(() -> {
            long[] s = Store.walk(null);
            JSObject o = new JSObject();
            o.put("files", s[0]);
            o.put("bytes", s[1]);
            try { o.put("free", Environment.getExternalStorageDirectory().getUsableSpace()); } catch (Exception e) { o.put("free", 0); }
            o.put("storage", Store.granted(ctx()));
            call.resolve(o);
        });
    }

    @PluginMethod
    public void list(PluginCall call) {
        getBridge().execute(() -> {
            List<String> urls = new ArrayList<>();
            Store.walk(urls);
            JSObject o = new JSObject();
            o.put("urls", new JSArray(urls));
            call.resolve(o);
        });
    }

    @PluginMethod
    public void has(PluginCall call) {
        call.resolve(new JSObject().put("has", Store.has(call.getString("url", ""))));
    }

    @PluginMethod
    public void requestStorage(PluginCall call) {
        if (Store.granted(ctx())) { Store.ensure(); call.resolve(new JSObject().put("storage", true)); return; }
        try {
            if (Build.VERSION.SDK_INT >= 30) {
                Intent i = new Intent(Settings.ACTION_MANAGE_APP_ALL_FILES_ACCESS_PERMISSION, Uri.parse("package:" + ctx().getPackageName()));
                try { getActivity().startActivity(i); } catch (Exception e) { getActivity().startActivity(new Intent(Settings.ACTION_MANAGE_ALL_FILES_ACCESS_PERMISSION)); }
            } else {
                ActivityCompat.requestPermissions(getActivity(), new String[]{Manifest.permission.WRITE_EXTERNAL_STORAGE, Manifest.permission.READ_EXTERNAL_STORAGE}, 41);
            }
        } catch (Exception ignored) {}
        call.resolve(new JSObject().put("storage", false));
    }

    @PluginMethod
    public void requestNotifications(PluginCall call) {
        if (Build.VERSION.SDK_INT >= 33 && !NotificationManagerCompat.from(ctx()).areNotificationsEnabled()) {
            ActivityCompat.requestPermissions(getActivity(), new String[]{Manifest.permission.POST_NOTIFICATIONS}, 42);
        }
        call.resolve();
    }

    @PluginMethod
    public void requestBattery(PluginCall call) {
        if (!batteryFree()) {
            try {
                getActivity().startActivity(new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:" + ctx().getPackageName())));
            } catch (Exception e) {
                try { getActivity().startActivity(new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)); } catch (Exception ignored) {}
            }
        }
        call.resolve();
    }

    @PluginMethod
    public void download(PluginCall call) {
        if (!Store.granted(ctx())) { call.reject("storage"); return; }
        final String id = call.getString("id", "all");
        final JSArray urls = call.getArray("urls", new JSArray());
        getBridge().execute(() -> {
            try {
                File list = new File(ctx().getCacheDir(), "download-list.json");
                try (FileOutputStream o = new FileOutputStream(list)) { o.write(urls.toString().getBytes(StandardCharsets.UTF_8)); }
                DownloadService.start(ctx(), id, list);
                call.resolve();
            } catch (Exception e) {
                call.reject(String.valueOf(e.getMessage()));
            }
        });
    }

    @PluginMethod
    public void stopDownload(PluginCall call) {
        DownloadService.stop(ctx());
        call.resolve();
    }

    @PluginMethod
    public void downloadState(PluginCall call) {
        JSONObject l = DownloadService.last;
        try { call.resolve(l == null ? new JSObject() : JSObject.fromJSONObject(l)); } catch (Exception e) { call.resolve(new JSObject()); }
    }

    @PluginMethod
    public void remove(PluginCall call) {
        final JSArray urls = call.getArray("urls", new JSArray());
        getBridge().execute(() -> {
            int n = 0;
            try {
                for (int i = 0; i < urls.length(); i++) {
                    File f = Store.fileFor(urls.getString(i));
                    if (f != null && f.isFile() && f.delete()) n++;
                }
            } catch (Exception ignored) {}
            call.resolve(new JSObject().put("removed", n));
        });
    }

    @PluginMethod
    public void removeAudio(PluginCall call) {
        getBridge().execute(() -> {
            List<String> urls = new ArrayList<>();
            Store.walk(urls);
            int n = 0;
            for (String u : urls) {
                if (u.toLowerCase().endsWith(".mp3")) {
                    File f = Store.fileFor(u);
                    if (f != null && f.delete()) n++;
                }
            }
            call.resolve(new JSObject().put("removed", n));
        });
    }

    /** What is playing, for the lock screen and the notification. */
    @PluginMethod
    public void media(PluginCall call) {
        PlayService.meta(call.getString("title", null), call.getString("artist", null));
        call.resolve();
    }

    @PluginMethod
    public void keepAlive(PluginCall call) {
        PlayService.set(ctx(), call.getBoolean("on", false), call.getString("title", null));
        call.resolve();
    }

    /** Switch to an update that has been downloaded (reloads the screens; downloads and settings stay). */
    @PluginMethod
    public void applyWeb(PluginCall call) {
        final File d = WebUpdater.servedDir(ctx());
        if (d == null) { call.resolve(new JSObject().put("applied", false)); return; }
        call.resolve(new JSObject().put("applied", true));
        getActivity().runOnUiThread(() -> getBridge().setServerBasePath(d.getAbsolutePath()));
    }

    @PluginMethod
    public void checkUpdates(PluginCall call) {
        getBridge().execute(() -> {
            JSObject o = new JSObject();
            try { o.put("webLatest", WebUpdater.check(ctx())); } catch (Exception e) { o.put("webLatest", 0); o.put("webError", String.valueOf(e.getMessage())); }
            o.put("webVersion", WebUpdater.currentVersion(ctx()));
            o.put("webReady", WebUpdater.readyVersion);
            o.put("appCode", appCode());
            o.put("selfUpdate", SelfUpdater.silentPossible(ctx()));
            o.put("needsTap", SelfUpdater.needsTap(ctx()));
            o.put("selfNote", SelfUpdater.lastNote(ctx()));
            SelfUpdater.checkAsync(ctx());
            try {
                Map<String, String> h = new HashMap<>();
                h.put("Accept", "application/vnd.github+json");
                JSONObject r = new JSONObject(Net.getText(REPO_API, h));
                String tag = r.optString("tag_name", "");
                int latest = tag.startsWith("android-") ? Integer.parseInt(tag.substring(8)) : 0;
                String url = "";
                JSONArray as = r.optJSONArray("assets");
                if (as != null) for (int i = 0; i < as.length(); i++) {
                    JSONObject a = as.getJSONObject(i);
                    if (a.optString("name").endsWith(".apk")) url = a.optString("browser_download_url");
                }
                o.put("appLatest", latest);
                o.put("appUrl", url);
            } catch (Exception e) {
                o.put("appLatest", 0);
            }
            call.resolve(o);
        });
    }

    /** Downloads the newest app file and opens Android's installer. Your folder and settings are kept. */
    @PluginMethod
    public void installApp(PluginCall call) {
        final String url = call.getString("url", "");
        if (!url.startsWith("https://github.com/ssadeeqib-arch/qiyam/releases/")) { call.reject("bad url"); return; }
        if (Build.VERSION.SDK_INT >= 26 && !ctx().getPackageManager().canRequestPackageInstalls()) {
            try {
                getActivity().startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + ctx().getPackageName())));
            } catch (Exception ignored) {}
            call.reject("permission");
            return;
        }
        getBridge().execute(() -> {
            try {
                File dir = new File(ctx().getCacheDir(), "apk");
                dir.mkdirs();
                File apk = new File(dir, "qiyam.apk");
                apk.delete();
                Net.fetchTo(url, apk, null);
                Uri uri = FileProvider.getUriForFile(ctx(), ctx().getPackageName() + ".fileprovider", apk);
                Intent i = new Intent(Intent.ACTION_VIEW).setDataAndType(uri, "application/vnd.android.package-archive")
                    .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                getActivity().startActivity(i);
                call.resolve();
            } catch (Exception e) {
                call.reject(String.valueOf(e.getMessage()));
            }
        });
    }
}
