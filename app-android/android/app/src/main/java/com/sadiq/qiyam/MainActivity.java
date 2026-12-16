package com.sadiq.qiyam;

import android.os.Bundle;
import android.view.View;
import android.webkit.WebView;

import com.getcapacitor.BridgeActivity;

import java.lang.ref.WeakReference;

public class MainActivity extends BridgeActivity {
    private static WeakReference<MainActivity> current = new WeakReference<>(null);

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(QiyamPlugin.class);
        super.onCreate(savedInstanceState);
        current = new WeakReference<>(this);
        bridge.setWebViewClient(new QiyamWebViewClient(bridge));
        // The screens run in their own process. By default Android may freeze it when Qiyam is not on screen, which
        // stopped lock-screen Play from working after a pause. Keep it as important as the app itself: while the
        // player is active the app runs in the foreground, so the screens can always answer the lock-screen buttons.
        try { bridge.getWebView().setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, false); } catch (Exception ignored) {}
        WebUpdater.checkAsync(getApplicationContext());
        SelfUpdater.checkAsync(getApplicationContext());
        lastCheck = System.currentTimeMillis();
    }

    private static long lastCheck;

    /** Closing Qiyam (back out of it, or swipe it away) ends the recitation and removes the lock-screen controls. */
    @Override
    public void onDestroy() {
        if (isFinishing() && !isChangingConfigurations()) PlayService.close(getApplicationContext());
        super.onDestroy();
    }

    @Override
    public void onResume() {
        super.onResume();
        current = new WeakReference<>(this);
        if (System.currentTimeMillis() - lastCheck > 30 * 60 * 1000L) {
            lastCheck = System.currentTimeMillis();
            SelfUpdater.checkAsync(getApplicationContext());
        }
    }

    @Override
    public void onPause() {
        super.onPause();
        if (PlayService.active) keepWebAlive();
    }

    @Override
    public void onStop() {
        super.onStop();
        if (PlayService.active) keepWebAlive();
        // Leaving Qiyam with nothing playing or downloading: a waiting app update installs itself now.
        if (!isChangingConfigurations()) {
            final android.content.Context c = getApplicationContext();
            new Thread(() -> SelfUpdater.installIfReady(c), "qiyam-self-install").start();
        }
    }

    /**
     * With the screen locked Android tells the page it is hidden, which slows or pauses it. While Qiyam is reciting,
     * the page is told it is still visible, so Radio and the focus list carry on from one recitation to the next.
     */
    static void keepWebAlive() {
        MainActivity a = current.get();
        if (a == null || a.bridge == null) return;
        final WebView w = a.bridge.getWebView();
        if (w == null) return;
        w.post(() -> {
            try {
                w.onResume();
                w.resumeTimers();
                w.dispatchWindowVisibilityChanged(View.VISIBLE);
            } catch (Exception ignored) {}
        });
    }
}
