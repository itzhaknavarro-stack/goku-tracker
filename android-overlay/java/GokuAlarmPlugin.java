package cl.goku.tracker;

import android.Manifest;
import android.app.NotificationManager;
import android.content.ComponentName;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.os.PowerManager;
import android.provider.MediaStore;
import android.provider.Settings;

import androidx.core.app.NotificationManagerCompat;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

@CapacitorPlugin(
        name = "GokuAlarm",
        permissions = {@Permission(alias = "notifications", strings = {Manifest.permission.POST_NOTIFICATIONS})}
)
public class GokuAlarmPlugin extends Plugin {

    @PluginMethod
    public void schedule(PluginCall call) {
        boolean enabled = Boolean.TRUE.equals(call.getBoolean("enabled", false));
        int hour = call.getInt("hour", 6), minute = call.getInt("minute", 30);
        int mask = 0;
        JSArray days = call.getArray("days");
        if (days != null) {
            try { for (int i = 0; i < days.length(); i++) mask |= 1 << days.getInt(i); } catch (Exception ignored) { }
        }
        Context c = getContext();
        AlarmScheduler.save(c, enabled, hour, minute, mask, call.getString("level", "hard"));
        long next = AlarmScheduler.schedule(c);
        JSObject r = new JSObject();
        r.put("next", next);
        call.resolve(r);
    }

    @PluginMethod
    public void test(PluginCall call) {
        int seconds = call.getInt("seconds", 60);
        JSObject r = new JSObject();
        r.put("at", AlarmScheduler.scheduleTest(getContext(), seconds));
        call.resolve(r);
    }

    @PluginMethod
    public void status(PluginCall call) {
        Context c = getContext();
        JSObject r = new JSObject();
        r.put("notifications", NotificationManagerCompat.from(c).areNotificationsEnabled());
        boolean full = true;
        if (Build.VERSION.SDK_INT >= 34) {
            NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
            full = nm.canUseFullScreenIntent();
        }
        r.put("fullScreen", full);
        PowerManager pm = (PowerManager) c.getSystemService(Context.POWER_SERVICE);
        r.put("battery", pm.isIgnoringBatteryOptimizations(c.getPackageName()));
        r.put("next", AlarmScheduler.prefs(c).getLong("next", -1));
        r.put("manufacturer", Build.MANUFACTURER);
        r.put("sdk", Build.VERSION.SDK_INT);
        call.resolve(r);
    }

    @PluginMethod
    public void ringing(PluginCall call) {
        JSObject r = new JSObject();
        r.put("ringing", AlarmService.ringing);
        r.put("test", AlarmService.test);
        if (getActivity() instanceof MainActivity) ((MainActivity) getActivity()).refreshFlags();
        call.resolve(r);
    }

    @PluginMethod
    public void quiet(PluginCall call) {
        AlarmService s = AlarmService.instance;
        if (s != null) s.setQuiet(Boolean.TRUE.equals(call.getBoolean("on", true)));
        call.resolve();
    }

    @PluginMethod
    public void stop(PluginCall call) {
        AlarmService s = AlarmService.instance;
        if (s != null) s.stopRinging();
        call.resolve();
    }

    @PluginMethod
    public void requestNotifications(PluginCall call) {
        if (Build.VERSION.SDK_INT < 33 || getPermissionState("notifications") == PermissionState.GRANTED) {
            call.resolve();
            return;
        }
        requestPermissionForAlias("notifications", call, "notifDone");
    }

    @PermissionCallback
    private void notifDone(PluginCall call) {
        call.resolve();
    }

    @PluginMethod
    public void openSettings(PluginCall call) {
        String kind = call.getString("kind", "app");
        Context c = getContext();
        String pkg = c.getPackageName();
        try {
            Intent i;
            switch (kind) {
                case "notifications":
                    i = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, pkg);
                    break;
                case "fullscreen":
                    if (Build.VERSION.SDK_INT >= 34) {
                        i = new Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, Uri.parse("package:" + pkg));
                    } else {
                        i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + pkg));
                    }
                    break;
                case "battery":
                    i = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:" + pkg));
                    break;
                case "autostart": {
                    // Pantalla de "Inicio automático" de Xiaomi/HyperOS; si no existe, abre la ficha de la app
                    i = new Intent().setComponent(new ComponentName("com.miui.securitycenter", "com.miui.permcenter.autostart.AutoStartManagementActivity"));
                    if (i.resolveActivity(c.getPackageManager()) == null) {
                        i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + pkg));
                    }
                    break;
                }
                default:
                    i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + pkg));
            }
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            c.startActivity(i);
            call.resolve();
        } catch (Exception e) {
            try {
                Intent i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + pkg)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                c.startActivity(i);
                call.resolve();
            } catch (Exception e2) {
                call.reject("No se pudo abrir los ajustes");
            }
        }
    }

    /** Guarda un respaldo JSON en Descargas/GokuTracker (no hace falta ningún permiso). */
    @PluginMethod
    public void saveBackup(PluginCall call) {
        String name = call.getString("filename", "respaldo-goku.json");
        String data = call.getString("data", "");
        if (data == null || data.isEmpty()) { call.reject("Sin datos"); return; }
        try {
            byte[] bytes = data.getBytes(StandardCharsets.UTF_8);
            String shown;
            if (Build.VERSION.SDK_INT >= 29) {
                ContentResolver cr = getContext().getContentResolver();
                ContentValues v = new ContentValues();
                v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
                v.put(MediaStore.MediaColumns.MIME_TYPE, "application/json");
                v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/GokuTracker");
                Uri uri = cr.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                if (uri == null) throw new Exception("insert");
                try (OutputStream os = cr.openOutputStream(uri)) { os.write(bytes); }
                shown = "Descargas/GokuTracker/" + name;
            } else {
                File dir = getContext().getExternalFilesDir(null);
                File f = new File(dir, name);
                try (FileOutputStream os = new FileOutputStream(f)) { os.write(bytes); }
                shown = f.getAbsolutePath();
            }
            JSObject r = new JSObject();
            r.put("path", shown);
            call.resolve(r);
        } catch (Exception e) {
            call.reject("No se pudo guardar: " + e.getMessage());
        }
    }

    @Override
    public void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        if (intent != null && intent.getBooleanExtra("ringing", false)) {
            JSObject r = new JSObject();
            r.put("test", intent.getBooleanExtra("test", false));
            notifyListeners("alarmRinging", r);
        }
    }
}
