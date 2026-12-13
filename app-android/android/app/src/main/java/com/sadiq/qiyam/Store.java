package com.sadiq.qiyam;

import android.Manifest;
import android.content.Context;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.util.Base64;

import androidx.core.content.ContextCompat;

import java.io.File;
import java.nio.charset.StandardCharsets;
import java.util.ArrayDeque;
import java.util.List;
import java.util.Locale;

/**
 * Where Qiyam keeps everything it downloads: an ordinary folder, Internal storage/Qiyam.
 * Each web address maps to one file, e.g.
 *   https://everyayah.com/data/Alafasy_128kbps/001001.mp3 -> Qiyam/files/everyayah.com/data/Alafasy_128kbps/001001.mp3
 * The folder belongs to the phone, not to Chrome or to the app: clearing Chrome or even uninstalling Qiyam leaves it in place.
 */
public final class Store {
    public static final String PAGES = "https://ssadeeqib-arch.github.io/qiyam/";
    private static final String Q = "~q~";

    private Store() {}

    public static File root() {
        return new File(Environment.getExternalStorageDirectory(), "Qiyam");
    }

    public static File filesDir() {
        return new File(root(), "files");
    }

    public static boolean granted(Context c) {
        if (Build.VERSION.SDK_INT >= 30) return Environment.isExternalStorageManager();
        return ContextCompat.checkSelfPermission(c, Manifest.permission.WRITE_EXTERNAL_STORAGE) == PackageManager.PERMISSION_GRANTED;
    }

    /** Creates the folder, with a .nomedia marker so the gallery and music apps do not list 20,000 Quran files. */
    public static void ensure() {
        File r = root();
        if (!r.isDirectory()) r.mkdirs();
        File files = filesDir();
        if (!files.isDirectory()) files.mkdirs();
        File nm = new File(r, ".nomedia");
        try { if (!nm.exists()) nm.createNewFile(); } catch (Exception ignored) {}
        File readme = new File(r, "README.txt");
        try {
            if (!readme.exists()) {
                java.io.FileOutputStream o = new java.io.FileOutputStream(readme);
                o.write(("Qiyam keeps its downloads here: recitations, Mushaf pages, translation and tafsir.\n"
                    + "Please do not delete this folder. If you reinstall Qiyam, it will find everything here again.\n").getBytes(StandardCharsets.UTF_8));
                o.close();
            }
        } catch (Exception ignored) {}
    }

    /** The relative file path for a web address, or null if it is not something Qiyam stores. */
    public static String rel(String url) {
        try {
            Uri u = Uri.parse(url);
            String scheme = u.getScheme();
            if (scheme == null || !(scheme.equals("https") || scheme.equals("http"))) return null;
            String host = u.getHost();
            if (host == null || host.isEmpty() || host.equals("localhost")) return null;
            String path = u.getEncodedPath();
            if (path == null || path.isEmpty() || path.equals("/")) path = "/index";
            if (path.endsWith("/")) path = path + "index";
            for (String seg : path.split("/")) if (seg.equals("..") || seg.equals(".")) return null;
            String r = host.toLowerCase(Locale.ROOT) + path;
            String q = u.getEncodedQuery();
            if (q != null && !q.isEmpty()) {
                r = r + Q + Base64.encodeToString(q.getBytes(StandardCharsets.UTF_8), Base64.URL_SAFE | Base64.NO_WRAP | Base64.NO_PADDING);
            }
            return r;
        } catch (Exception e) {
            return null;
        }
    }

    public static File fileFor(String url) {
        String r = rel(url);
        return r == null ? null : new File(filesDir(), r);
    }

    /** The web address a stored file stands for (the reverse of rel). */
    public static String urlFor(String rel) {
        int i = rel.indexOf(Q);
        if (i < 0) return "https://" + rel;
        String q = new String(Base64.decode(rel.substring(i + Q.length()), Base64.URL_SAFE | Base64.NO_WRAP | Base64.NO_PADDING), StandardCharsets.UTF_8);
        return "https://" + rel.substring(0, i) + "?" + q;
    }

    public static boolean has(String url) {
        File f = fileFor(url);
        return f != null && f.isFile() && f.length() > 0;
    }

    /** Small files that are saved the first time they are opened, so anything read once stays readable offline. */
    public static boolean writeThrough(String url) {
        String h = Uri.parse(url).getHost();
        if (h == null) return false;
        if (h.equals("api.alquran.cloud") || h.equals("cdn.jsdelivr.net") || h.equals("fonts.googleapis.com") || h.equals("fonts.gstatic.com")) return true;
        return url.startsWith(PAGES) && (url.matches(".*/mushaf/\\d{3}\\.webp(\\?.*)?$") || url.contains("/data/") || isFresh(url));
    }

    /** Index files on the site that can grow over time: served from the folder at once, then refreshed quietly. */
    public static boolean isFresh(String url) {
        String p = Uri.parse(url).getPath();
        return url.startsWith(PAGES) && p != null && p.endsWith(".json") && !p.contains("/data/timing/") && !p.contains("/data/pauses/");
    }

    public static String mime(String url) {
        String p = Uri.parse(url).getPath();
        String h = Uri.parse(url).getHost();
        p = p == null ? "" : p.toLowerCase(Locale.ROOT);
        if (p.endsWith(".mp3")) return "audio/mpeg";
        if (p.endsWith(".webp")) return "image/webp";
        if (p.endsWith(".png")) return "image/png";
        if (p.endsWith(".jpg") || p.endsWith(".jpeg")) return "image/jpeg";
        if (p.endsWith(".json")) return "application/json";
        if (p.endsWith(".css") || "fonts.googleapis.com".equals(h)) return "text/css";
        if (p.endsWith(".woff2")) return "font/woff2";
        if (p.endsWith(".woff")) return "font/woff";
        if (p.endsWith(".ttf")) return "font/ttf";
        if (p.endsWith(".js")) return "text/javascript";
        if (p.endsWith(".html")) return "text/html";
        if ("api.alquran.cloud".equals(h)) return "application/json";
        return "application/octet-stream";
    }

    public static boolean isText(String mime) {
        return mime.startsWith("text/") || mime.equals("application/json");
    }

    /** Walks the folder once: every saved web address, the number of files and their total size. */
    public static long[] walk(List<String> urls) {
        long n = 0, bytes = 0;
        File base = filesDir();
        if (!base.isDirectory()) return new long[]{0, 0};
        int cut = base.getAbsolutePath().length() + 1;
        ArrayDeque<File> stack = new ArrayDeque<>();
        stack.push(base);
        while (!stack.isEmpty()) {
            File d = stack.pop();
            File[] kids = d.listFiles();
            if (kids == null) continue;
            for (File f : kids) {
                if (f.isDirectory()) { stack.push(f); continue; }
                String name = f.getName();
                if (name.endsWith(".part") || f.length() == 0) continue;
                n++;
                bytes += f.length();
                if (urls != null) urls.add(urlFor(f.getAbsolutePath().substring(cut)));
            }
        }
        return new long[]{n, bytes};
    }
}
