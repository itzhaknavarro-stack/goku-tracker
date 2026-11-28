package cl.goku.tracker;

import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowManager;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(GokuAlarmPlugin.class);
        super.onCreate(savedInstanceState);
        // Permite que el podcast arranque solo al terminar el quiz
        try { getBridge().getWebView().getSettings().setMediaPlaybackRequiresUserGesture(false); } catch (Exception ignored) { }
        applyLockScreenFlags(getIntent());
    }

    @Override
    public void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        applyLockScreenFlags(intent);
    }

    @Override
    public void onResume() {
        super.onResume();
        applyLockScreenFlags(getIntent());
    }

    /** Si la alarma está sonando, la pantalla se muestra sobre el bloqueo y se enciende. */
    private void applyLockScreenFlags(Intent intent) {
        boolean show = AlarmService.ringing;
        if (Build.VERSION.SDK_INT >= 27) {
            setShowWhenLocked(show);
            setTurnScreenOn(show);
        } else if (show) {
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON);
        }
        if (show) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    }
}
