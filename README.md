# Goku Tracker · Fase 2 (APK con alarma nativa)

Tracker de hábitos multi-mes + desafío matutino de metalurgia + podcasts con transcripción.
La web (HTML/CSS/JS sin compilar) sigue funcionando en GitHub Pages; GitHub Actions la empaqueta además como APK de Android con alarma real.

## Estructura
```
index.html · manifest.webmanifest · sw.js · css/ · js/ · icons/
media_extraida/ y media/podcasts/      tus imágenes, clips y los 3 .m4a (los subes tú)
js/native.js                           puente con Android (no hace nada en el navegador)
android-overlay/java/                  alarma nativa: AlarmScheduler, AlarmReceiver, AlarmService, BootReceiver, GokuAlarmPlugin, MainActivity
android-overlay/res/                   ícono de la app
android-overlay/debug.keystore         firma fija (para poder actualizar la app sin desinstalarla)
scripts/patch-android.js               agrega permisos y servicios al proyecto Android
capacitor.config.json · package.json
.github/workflows/build-apk.yml        compila el APK en GitHub Actions
```

## Cómo se compila
Cada vez que subes cambios a `main` (o presionas «Run workflow» en Actions) se crea el APK en
Actions → ejecución → «Artifacts» → `goku-tracker-apk`.

## Cómo funciona la alarma
1. A la hora elegida suena la alarma (volumen de alarma + vibración) aunque el teléfono esté bloqueado.
2. Se abre el desafío sobre la pantalla de bloqueo; el volumen baja mientras respondes.
3. Al acertar todas se apaga la alarma, se marca el hábito y suena el podcast.
4. Seguro: si nadie responde, se apaga sola a los 20 minutos.

## Respaldos
En la app instalada, «Descargar respaldo» guarda el JSON en `Descargas/GokuTracker/`.
Además se guarda uno automático (`goku-auto-AAAA-MM-DD.json`) una vez por semana al abrir la app.
