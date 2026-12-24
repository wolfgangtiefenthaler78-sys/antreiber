package at.mayoka.antreiber;

import android.content.res.Configuration;
import android.graphics.drawable.ColorDrawable;
import android.os.Build;
import android.os.Bundle;
import android.view.Window;
import android.webkit.CookieManager;
import androidx.core.content.ContextCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import androidx.webkit.WebViewFeature;
import com.getcapacitor.BridgeActivity;
import java.net.CookieHandler;

/** Leisten oben (Uhrzeit, Akku) und unten haben immer die Farbe der Seite, die Symbole darauf bleiben gut lesbar. */
public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        keineCookies();
        leistenAnpassen();
    }

    /** Handy wechselt bei offener App zwischen hell und dunkel, zum Beispiel abends. */
    @Override
    public void onConfigurationChanged(Configuration newConfig) {
        super.onConfigurationChanged(newConfig);
        leistenAnpassen();
    }

    /**
     * Bei der Suche nach Neuerungen schickt GitHub Cookies mit, und Capacitor würde sie behalten. Die App braucht keine:
     * keine annehmen und löschen, was ältere Fassungen gespeichert haben. (Steht so in src/rechtliches.html.)
     */
    private static void keineCookies() {
        CookieHandler.setDefault(null);
        try {
            CookieManager.getInstance().removeAllCookies(null);
        } catch (RuntimeException e) {
            // Baustein „Android System WebView“ fehlt: Dann gibt es auch keine Cookies
        }
    }

    private void leistenAnpassen() {
        boolean handyDunkel = !getResources().getBoolean(R.bool.light_bars), dunkel = handyDunkel && seiteKannDunkel();
        int farbe = ContextCompat.getColor(this, dunkel ? R.color.seite_dunkel : R.color.seite_hell);
        Window w = getWindow();
        w.setBackgroundDrawable(new ColorDrawable(farbe));
        w.setStatusBarColor(farbe);
        WindowInsetsControllerCompat leisten = WindowCompat.getInsetsController(w, w.getDecorView());
        leisten.setAppearanceLightStatusBars(!dunkel);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {   // davor bleibt die untere Leiste schwarz (siehe nav_bar)
            w.setNavigationBarColor(farbe);
            leisten.setAppearanceLightNavigationBars(!dunkel);
        }
    }

    /**
     * Veraltete Handys zeigen die Seite immer hell, auch wenn das Handy dunkel ist. Dann bleiben auch die Leisten hell.
     * Gemessen mit dem Baustein „Android System WebView“: Stand 2021 kann es nicht, Stand Jänner 2023 schon.
     */
    private static boolean seiteKannDunkel() {
        try {
            return WebViewFeature.isFeatureSupported(WebViewFeature.ALGORITHMIC_DARKENING);
        } catch (RuntimeException e) {
            return false;   // Baustein fehlt: Dafür zeigt Capacitor selbst einen Hinweis
        }
    }
}
