package at.mayoka.antreiber;

import android.content.Context;
import android.content.res.Configuration;
import android.graphics.drawable.ColorDrawable;
import android.os.Build;
import android.view.Window;
import androidx.appcompat.app.AppCompatDelegate;
import androidx.core.content.ContextCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import androidx.webkit.WebViewFeature;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    /**
     * Veraltete Handys (Baustein „Android System WebView“ von vor 2022) können die Seite nicht dunkel zeigen.
     * Dort bleibt die ganze App hell. Sonst wären nur die Leisten oben und unten dunkel.
     */
    @Override
    protected void attachBaseContext(Context base) {
        try {
            if (!WebViewFeature.isFeatureSupported(WebViewFeature.ALGORITHMIC_DARKENING)) {
                AppCompatDelegate.setDefaultNightMode(AppCompatDelegate.MODE_NIGHT_NO);
            }
        } catch (Throwable t) {
            // Baustein fehlt oder wird gerade erneuert: Dafür zeigt Capacitor selbst einen Hinweis
        }
        super.attachBaseContext(base);
    }

    /** Handy wechselt bei offener App zwischen hell und dunkel (z. B. abends): Leisten oben und unten mitziehen. */
    @Override
    public void onConfigurationChanged(Configuration newConfig) {
        super.onConfigurationChanged(newConfig);
        Window w = getWindow();
        int farbe = ContextCompat.getColor(this, R.color.splash_bg);
        boolean hell = getResources().getBoolean(R.bool.light_bars);
        w.setBackgroundDrawable(new ColorDrawable(farbe));
        w.setStatusBarColor(farbe);
        w.setNavigationBarColor(ContextCompat.getColor(this, R.color.nav_bar));
        WindowInsetsControllerCompat leisten = WindowCompat.getInsetsController(w, w.getDecorView());
        leisten.setAppearanceLightStatusBars(hell);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) leisten.setAppearanceLightNavigationBars(hell);
    }
}
