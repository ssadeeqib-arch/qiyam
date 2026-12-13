package com.sadiq.qiyam;

import android.app.Activity;
import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;

/**
 * Keeps the app's screens and features up to date without reinstalling. The published site lists its files and their
 * fingerprints in native/web.json; when its version is newer, only the changed files are fetched, checked, and the new
 * version is switched in (now if you are idle, otherwise the next time Qiyam opens). Your downloads are not touched.
 */
public final class WebUpdater {
    public interface Listener { void onReady(int version); }

    public static volatile Listener listener;
    public static volatile int readyVersion = 0;
    private static final Object LOCK = new Object();

    private WebUpdater() {}

    static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences(com.getcapacitor.plugin.WebView.WEBVIEW_PREFS_NAME, Activity.MODE_PRIVATE);
    }

    /** The folder the app is currently served from, or null when it runs the copy built into the app. */
    static File servedDir(Context c) {
        String p = prefs(c).getString(com.getcapacitor.plugin.WebView.CAP_SERVER_PATH, null);
        if (p == null || p.isEmpty()) return null;
        File f = new File(p);
        return f.isDirectory() ? f : null;
    }

    static InputStream openCurrent(Context c, String path) throws IOException {
        File d = servedDir(c);
        if (d != null) return new FileInputStream(new File(d, path));
        return c.getAssets().open("public/" + path);
    }

    static JSONObject currentManifest(Context c) {
        try (InputStream in = openCurrent(c, "native/web.json")) {
            java.io.ByteArrayOutputStream o = new java.io.ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            int n;
            while ((n = in.read(buf)) > 0) o.write(buf, 0, n);
            return new JSONObject(o.toString("UTF-8"));
        } catch (Exception e) {
            return null;
        }
    }

    public static int currentVersion(Context c) {
        JSONObject m = currentManifest(c);
        return m == null ? 0 : m.optInt("v", 0);
    }

    public static void checkAsync(final Context c) {
        new Thread(() -> {
            try { check(c); } catch (Exception ignored) {}
        }, "qiyam-web-update").start();
    }

    /** Returns the newest version available on the site (0 if it could not be reached). */
    public static int check(Context c) throws Exception {
        synchronized (LOCK) {
            if (!Net.online(c)) return 0;
            JSONObject latest = new JSONObject(Net.getText(Store.PAGES + "native/web.json?t=" + System.currentTimeMillis(), null));
            int lv = latest.optInt("v", 0);
            int cv = currentVersion(c);
            if (lv <= cv || lv <= readyVersion) return lv;
            Map<String, String> have = new HashMap<>();
            JSONObject cur = currentManifest(c);
            if (cur != null) {
                JSONArray cf = cur.optJSONArray("files");
                if (cf != null) for (int i = 0; i < cf.length(); i++) { JSONArray e = cf.getJSONArray(i); have.put(e.getString(0), e.getString(1)); }
            }
            File base = new File(c.getFilesDir(), "web");
            File tmp = new File(base, lv + ".tmp");
            File dir = new File(base, String.valueOf(lv));
            deleteTree(tmp);
            JSONArray files = latest.getJSONArray("files");
            for (int i = 0; i < files.length(); i++) {
                JSONArray e = files.getJSONArray(i);
                String path = e.getString(0), sha = e.getString(1);
                if (path.contains("..")) throw new IOException("Bad path");
                File out = new File(tmp, path);
                out.getParentFile().mkdirs();
                boolean copied = false;
                if (sha.equals(have.get(path))) {
                    try (InputStream in = openCurrent(c, path); OutputStream o = new FileOutputStream(out)) {
                        byte[] buf = new byte[65536];
                        int n;
                        while ((n = in.read(buf)) > 0) o.write(buf, 0, n);
                        copied = true;
                    } catch (Exception ignored) {}
                    if (copied) {
                        try (InputStream in = new FileInputStream(out)) { copied = sha.equals(Net.sha1(in)); }
                    }
                }
                if (!copied) {
                    String got = Net.fetchTo(Store.PAGES + path + "?v=" + lv, out, null);
                    if (!sha.equals(got)) throw new IOException("Checksum mismatch for " + path);
                }
            }
            File mf = new File(tmp, "native/web.json");
            mf.getParentFile().mkdirs();
            try (OutputStream o = new FileOutputStream(mf)) { o.write(latest.toString().getBytes(StandardCharsets.UTF_8)); }
            deleteTree(dir);
            if (!tmp.renameTo(dir)) throw new IOException("Cannot activate update");
            File served = servedDir(c);
            prefs(c).edit().putString(com.getcapacitor.plugin.WebView.CAP_SERVER_PATH, dir.getAbsolutePath()).apply();
            File[] old = base.listFiles();
            if (old != null) for (File f : old) if (!f.equals(dir) && !f.equals(served)) deleteTree(f);
            readyVersion = lv;
            Listener l = listener;
            if (l != null) l.onReady(lv);
            return lv;
        }
    }

    static void deleteTree(File f) {
        if (f == null || !f.exists()) return;
        File[] k = f.listFiles();
        if (k != null) for (File x : k) deleteTree(x);
        f.delete();
    }
}
