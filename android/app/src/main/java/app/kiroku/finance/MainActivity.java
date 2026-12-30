package app.kiroku.finance;

import android.content.res.Configuration;
import android.graphics.Color;
import android.os.Bundle;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import androidx.activity.EdgeToEdge;
import android.view.View;
import android.view.Window;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import androidx.core.splashscreen.SplashScreen;
import com.getcapacitor.BridgeActivity;
import com.capacitorjs.plugins.camera.CameraPlugin;
import com.capacitorjs.plugins.clipboard.ClipboardPlugin;
import com.capacitorjs.plugins.dialog.DialogPlugin;
import com.capacitorjs.plugins.geolocation.GeolocationPlugin;
import com.capacitorjs.plugins.localnotifications.LocalNotificationsPlugin;
import com.capacitorjs.plugins.preferences.PreferencesPlugin;
import com.capacitorjs.plugins.toast.ToastPlugin;
import io.capawesome.capacitorjs.plugins.appicon.AppIconPlugin;
import io.ionic.backgroundrunner.plugin.BackgroundRunnerPlugin;

public class MainActivity extends BridgeActivity {
  private SplashScreen splashScreen;

  @Override
  public void onCreate(Bundle savedInstanceState) {
    splashScreen = SplashScreen.install(this);
    super.onCreate(savedInstanceState);
    EdgeToEdge.enable(this);

    Window window = getWindow();

    // Content extends behind system bars — web content fills the entire physical screen
    WindowCompat.setDecorFitsSystemWindows(window, false);

    // System bars transparent (top + bottom), not drawing any background
    window.setStatusBarColor(Color.TRANSPARENT);
    window.setNavigationBarColor(Color.TRANSPARENT);

    // Icon appearance: dark icons on light background, light icons on dark background
    boolean isDark = (getResources().getConfiguration().uiMode
        & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
    View decorView = window.getDecorView();
    WindowInsetsControllerCompat insetsController = new WindowInsetsControllerCompat(window, decorView);
    insetsController.setAppearanceLightStatusBars(!isDark);
    insetsController.setAppearanceLightNavigationBars(!isDark);

    this.registerPlugin(CameraPlugin.class);
    this.registerPlugin(ClipboardPlugin.class);
    this.registerPlugin(GeolocationPlugin.class);
    this.registerPlugin(LocalNotificationsPlugin.class);
    this.registerPlugin(PreferencesPlugin.class);
    this.registerPlugin(ToastPlugin.class);
    this.registerPlugin(DialogPlugin.class);
    this.registerPlugin(AppIconPlugin.class);
    this.registerPlugin(BackgroundRunnerPlugin.class);

    // Hilangkan splash screen native ketika konten web selesai dimuat
    this.bridge.getWebView().setWebViewClient(new WebViewClient() {
      @Override
      public void onPageFinished(WebView view, String url) {
        splashScreen.remove();
      }
    });
  }
}
