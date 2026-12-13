package com.sadiq.qiyam;

import android.content.Context;
import android.net.ConnectivityManager;
import android.net.NetworkCapabilities;
import android.os.Build;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.util.Map;

/** Plain, careful downloading: a file is written beside its final place and only renamed once it is complete. */
public final class Net {
    public static final String UA = "Qiyam-Android";

    private Net() {}

    /** Thrown when the phone has no room left, so a download can stop instead of retrying. */
    public static class FullException extends IOException {
        public FullException(String m) { super(m); }
    }

    public static boolean online(Context c) {
        try {
            ConnectivityManager cm = (ConnectivityManager) c.getSystemService(Context.CONNECTIVITY_SERVICE);
            if (cm == null) return true;
            if (Build.VERSION.SDK_INT >= 23) {
                NetworkCapabilities nc = cm.getNetworkCapabilities(cm.getActiveNetwork());
                return nc != null && nc.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET);
            }
            android.net.NetworkInfo ni = cm.getActiveNetworkInfo();
            return ni != null && ni.isConnected();
        } catch (Exception e) {
            return true;
        }
    }

    static HttpURLConnection open(String url, Map<String, String> headers) throws IOException {
        String u = url;
        for (int hop = 0; hop < 6; hop++) {
            HttpURLConnection c = (HttpURLConnection) new URL(u).openConnection();
            c.setInstanceFollowRedirects(false);
            c.setConnectTimeout(20000);
            c.setReadTimeout(60000);
            c.setRequestProperty("User-Agent", UA);
            if (headers != null) for (Map.Entry<String, String> e : headers.entrySet()) c.setRequestProperty(e.getKey(), e.getValue());
            int code = c.getResponseCode();
            if (code >= 300 && code < 400) {
                String loc = c.getHeaderField("Location");
                c.disconnect();
                if (loc == null) throw new IOException("Redirect without a location");
                u = new URL(new URL(u), loc).toString();
                continue;
            }
            return c;
        }
        throw new IOException("Too many redirects");
    }

    /** Downloads url into dest. Returns the SHA-1 of what was written (hex). */
    public static String fetchTo(String url, File dest, Map<String, String> headers) throws IOException {
        HttpURLConnection c = open(url, headers);
        try {
            int code = c.getResponseCode();
            if (code != 200) throw new IOException("HTTP " + code);
            File dir = dest.getParentFile();
            if (dir != null && !dir.isDirectory() && !dir.mkdirs() && !dir.isDirectory()) throw new IOException("Cannot create " + dir);
            File part = new File(dir, dest.getName() + "." + Thread.currentThread().getId() + ".part");
            long expected = c.getContentLengthLong();
            long got = 0;
            MessageDigest md;
            try { md = MessageDigest.getInstance("SHA-1"); } catch (Exception e) { md = null; }
            try (InputStream in = c.getInputStream(); FileOutputStream out = new FileOutputStream(part)) {
                byte[] buf = new byte[64 * 1024];
                int n;
                while ((n = in.read(buf)) > 0) {
                    out.write(buf, 0, n);
                    if (md != null) md.update(buf, 0, n);
                    got += n;
                }
                out.getFD().sync();
            } catch (IOException e) {
                part.delete();
                String m = String.valueOf(e.getMessage());
                if (m.contains("ENOSPC") || m.contains("No space left")) throw new FullException(m);
                throw e;
            }
            if (got == 0 || (expected > 0 && got != expected)) {
                part.delete();
                throw new IOException("Incomplete file");
            }
            if (!part.renameTo(dest)) {
                dest.delete();
                if (!part.renameTo(dest)) { part.delete(); throw new IOException("Cannot save " + dest); }
            }
            return md == null ? "" : hex(md.digest());
        } finally {
            c.disconnect();
        }
    }

    public static String getText(String url, Map<String, String> headers) throws IOException {
        HttpURLConnection c = open(url, headers);
        try {
            int code = c.getResponseCode();
            if (code != 200) throw new IOException("HTTP " + code);
            try (InputStream in = c.getInputStream()) {
                ByteArrayOutputStream b = new ByteArrayOutputStream();
                byte[] buf = new byte[16384];
                int n;
                while ((n = in.read(buf)) > 0) b.write(buf, 0, n);
                return b.toString("UTF-8");
            }
        } finally {
            c.disconnect();
        }
    }

    public static String hex(byte[] d) {
        StringBuilder s = new StringBuilder();
        for (byte b : d) s.append(String.format("%02x", b));
        return s.toString();
    }

    public static String sha1(InputStream in) throws IOException {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-1");
            byte[] buf = new byte[65536];
            int n;
            while ((n = in.read(buf)) > 0) md.update(buf, 0, n);
            return hex(md.digest());
        } catch (java.security.NoSuchAlgorithmException e) {
            throw new IOException(e);
        } finally {
            in.close();
        }
    }
}
