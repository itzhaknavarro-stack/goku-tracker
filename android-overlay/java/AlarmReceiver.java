package cl.goku.tracker;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

import androidx.core.content.ContextCompat;

public class AlarmReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context ctx, Intent intent) {
        boolean test = intent.getBooleanExtra("test", false);
        // Primero deja programada la siguiente (así no se pierde aunque algo falle después)
        if (!test) AlarmScheduler.schedule(ctx);
        Intent svc = new Intent(ctx, AlarmService.class).putExtra("test", test);
        ContextCompat.startForegroundService(ctx, svc);
    }
}
