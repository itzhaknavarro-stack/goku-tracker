package cl.goku.tracker;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;

import java.util.Calendar;

/** Calcula la próxima alarma y la programa con AlarmManager.setAlarmClock (la más fiable en Android). */
public class AlarmScheduler {
    static final String PREFS = "goku_alarm";
    static final String ACTION_RING = "cl.goku.tracker.RING";

    static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    /** days: bit i = día i de la app (0 = lunes ... 6 = domingo). */
    static void save(Context c, boolean enabled, int hour, int minute, int daysMask, String level) {
        prefs(c).edit().putBoolean("enabled", enabled).putInt("hour", hour).putInt("minute", minute).putInt("days", daysMask).putString("level", level).apply();
    }

    static boolean dayEnabled(Calendar cal, int mask) {
        int appIdx = (cal.get(Calendar.DAY_OF_WEEK) + 5) % 7; // domingo(1)->6, lunes(2)->0 ... sábado(7)->5
        return (mask & (1 << appIdx)) != 0;
    }

    static long nextTrigger(int hour, int minute, int mask, long after) {
        if (mask == 0) return -1;
        for (int d = 0; d <= 8; d++) {
            Calendar c = Calendar.getInstance();
            c.setTimeInMillis(after);
            c.add(Calendar.DAY_OF_YEAR, d);
            c.set(Calendar.HOUR_OF_DAY, hour);
            c.set(Calendar.MINUTE, minute);
            c.set(Calendar.SECOND, 0);
            c.set(Calendar.MILLISECOND, 0);
            if (c.getTimeInMillis() > after && dayEnabled(c, mask)) return c.getTimeInMillis();
        }
        return -1;
    }

    static PendingIntent ringIntent(Context c, boolean test) {
        Intent i = new Intent(c, AlarmReceiver.class).setAction(ACTION_RING).putExtra("test", test);
        return PendingIntent.getBroadcast(c, test ? 2 : 1, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static PendingIntent showIntent(Context c) {
        Intent i = new Intent(c, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(c, 3, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    /** Programa (o cancela) la próxima alarma real según lo guardado. Devuelve la hora programada o -1. */
    static long schedule(Context c) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        SharedPreferences p = prefs(c);
        am.cancel(ringIntent(c, false));
        if (!p.getBoolean("enabled", false)) { p.edit().putLong("next", -1).apply(); return -1; }
        long next = nextTrigger(p.getInt("hour", 6), p.getInt("minute", 30), p.getInt("days", 0), System.currentTimeMillis());
        p.edit().putLong("next", next).apply();
        if (next < 0) return -1;
        am.setAlarmClock(new AlarmManager.AlarmClockInfo(next, showIntent(c)), ringIntent(c, false));
        return next;
    }

    /** Alarma de prueba (no toca la programación real). */
    static long scheduleTest(Context c, int seconds) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        long at = System.currentTimeMillis() + seconds * 1000L;
        am.setAlarmClock(new AlarmManager.AlarmClockInfo(at, showIntent(c)), ringIntent(c, true));
        return at;
    }
}
