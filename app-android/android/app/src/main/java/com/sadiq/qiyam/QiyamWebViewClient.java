package com.sadiq.qiyam;

import android.content.Context;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;

import com.getcapacitor.Bridge;
import com.getcapacitor.BridgeWebViewClient;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FilterInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Map;

/**
 * Every request the app makes passes through here first. If the file is in Internal storage/Qiyam it is served from
 * there (with byte ranges, so seeking in a long surah is instant); small text and Mushaf pages are saved the first time
 * they are opened; anything else goes to the internet as usual.
 */
public class QiyamWebViewClient extends BridgeWebViewClient {
    private final Context ctx;

    public QiyamWebViewClient(Bridge bridge) {
        super(bridge);
        this.ctx = bridge.getContext().getApplicationContext();
    }

    @Override
    public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
        try {
            String url = req.getUrl().toString();
            if ("GET".equalsIgnoreCase(req.getMethod())) {
                File f = Store.fileFor(url);
                if (f != null) {
                    if (f.isFile() && f.length() > 0) {
                        if (Store.isFresh(url) && Store.granted(ctx) && Net.online(ctx)) refreshLater(url, f);
                        return serve(f, Store.mime(url), req.getRequestHeaders());
                    }
                    if (Store.writeThrough(url) && Store.granted(ctx) && Net.online(ctx)) {
                        Map<String, String> h = new HashMap<>();
                        String ua = header(req.getRequestHeaders(), "User-Agent");
                        if (ua != null) h.put("User-Agent", ua);
                        try {
                            Store.ensure();
                            Net.fetchTo(url, f, h);
                            if (f.isFile() && f.length() > 0) {
                        if (Store.isFresh(url) && Store.granted(ctx) && Net.online(ctx)) refreshLater(url, f);
                        return serve(f, Store.mime(url), req.getRequestHeaders());
                    }
                        } catch (Exception ignored) {
                            // fall through to the normal network request
                        }
                    }
                }
            }
            if ("localhost".equals(req.getUrl().getHost())) {
                String path = req.getUrl().getPath();
                if (path == null || path.equals("/") || path.endsWith(".html")) return allowBridge(super.shouldInterceptRequest(view, req));
            }
        } catch (Exception ignored) {}
        return super.shouldInterceptRequest(view, req);
    }

    /**
     * Capacitor connects the screens to the phone with a small script it writes into the page. The page's security
     * policy only allows scripts from its own files, so inside the app that one inline script is allowed as well.
     */
    static WebResourceResponse allowBridge(WebResourceResponse r) {
        if (r == null || r.getData() == null) return r;
        try {
            java.io.ByteArrayOutputStream o = new java.io.ByteArrayOutputStream();
            byte[] buf = new byte[65536];
            int n;
            InputStream in = r.getData();
            while ((n = in.read(buf)) > 0) o.write(buf, 0, n);
            in.close();
            String html = o.toString("UTF-8").replace("script-src 'self';", "script-src 'self' 'unsafe-inline';");
            return new WebResourceResponse(r.getMimeType(), r.getEncoding() == null ? "utf-8" : r.getEncoding(), r.getStatusCode(),
                r.getReasonPhrase() == null || r.getReasonPhrase().isEmpty() ? "OK" : r.getReasonPhrase(), r.getResponseHeaders(),
                new ByteArrayInputStream(html.getBytes(java.nio.charset.StandardCharsets.UTF_8)));
        } catch (Exception e) {
            return r;
        }
    }

    private static final java.util.Set<String> refreshing = java.util.Collections.synchronizedSet(new java.util.HashSet<>());

    static void refreshLater(final String url, final File f) {
        if (!refreshing.add(url)) return;
        new Thread(() -> {
            try { Net.fetchTo(url, f, null); } catch (Exception ignored) {} finally { refreshing.remove(url); }
        }, "qiyam-refresh").start();
    }

    static String header(Map<String, String> h, String name) {
        if (h == null) return null;
        for (Map.Entry<String, String> e : h.entrySet()) if (e.getKey() != null && e.getKey().equalsIgnoreCase(name)) return e.getValue();
        return null;
    }

    static WebResourceResponse serve(File f, String mime, Map<String, String> reqHeaders) throws IOException {
        long len = f.length();
        Map<String, String> h = new HashMap<>();
        h.put("Access-Control-Allow-Origin", "*");
        h.put("Accept-Ranges", "bytes");
        h.put("Cache-Control", "no-cache");
        String enc = Store.isText(mime) ? "utf-8" : null;
        String range = header(reqHeaders, "Range");
        if (range != null && range.startsWith("bytes=")) {
            String spec = range.substring(6).split(",")[0].trim();
            String[] p = spec.split("-", -1);
            long s, e;
            try {
                if (p[0].isEmpty()) {
                    long n = Long.parseLong(p[1]);
                    s = Math.max(0, len - n);
                    e = len - 1;
                } else {
                    s = Long.parseLong(p[0]);
                    e = (p.length > 1 && !p[1].isEmpty()) ? Math.min(Long.parseLong(p[1]), len - 1) : len - 1;
                }
            } catch (NumberFormatException x) {
                s = 0;
                e = len - 1;
            }
            if (s >= len || s > e) {
                h.put("Content-Range", "bytes */" + len);
                return new WebResourceResponse(mime, enc, 416, "Range Not Satisfiable", h, new ByteArrayInputStream(new byte[0]));
            }
            // Android's WebView moves to the start of the requested range itself (it skips the stream we hand it),
            // so the stream must begin at byte 0. Positioning it here as well skipped twice, which stopped long
            // recordings part-way and broke seeking (fixed in build 4).
            long n = e - s + 1;
            h.put("Content-Range", "bytes " + s + "-" + e + "/" + len);
            h.put("Content-Length", String.valueOf(n));
            return new WebResourceResponse(mime, enc, 206, "Partial Content", h, new FileInputStream(f));
        }
        h.put("Content-Length", String.valueOf(len));
        return new WebResourceResponse(mime, enc, 200, "OK", h, new FileInputStream(f));
    }

    /** Reads at most n bytes from the underlying stream. */
    static class Limited extends FilterInputStream {
        private long left;

        Limited(InputStream in, long n) {
            super(in);
            left = n;
        }

        @Override
        public int read() throws IOException {
            if (left <= 0) return -1;
            int b = super.read();
            if (b >= 0) left--;
            return b;
        }

        @Override
        public int read(byte[] b, int off, int len) throws IOException {
            if (left <= 0) return -1;
            int r = super.read(b, off, (int) Math.min(len, left));
            if (r > 0) left -= r;
            return r;
        }

        @Override
        public int available() throws IOException {
            return (int) Math.min(super.available(), left);
        }
    }
}
