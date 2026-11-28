package cl.goku.tracker;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Reprograma la alarma después de reiniciar el teléfono, actualizar la app o cambiar la hora/zona. */
public class BootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context ctx, Intent intent) {
        AlarmScheduler.schedule(ctx);
    }
}
