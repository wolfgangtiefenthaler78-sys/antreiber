package at.mayoka.antreiber;

import android.content.res.Configuration;
import android.graphics.drawable.ColorDrawable;
import android.os.Build;
import android.view.Window;
import androidx.core.content.ContextCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    /** Handy wechselt bei offener App zwischen hell und dunkel (z. B. abends): Leisten oben und unten mitziehen. */
    @Override
    public void onConfigurationChanged(Configuration newConfig) {
        super.onConfigurationChanged(newConfig);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) getTheme().rebase();   // damit auch die Seite den Wechsel mitbekommt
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
