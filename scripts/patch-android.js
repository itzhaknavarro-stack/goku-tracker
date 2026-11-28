/* Se ejecuta en GitHub Actions justo después de `npx cap add android`.
   Copia la alarma nativa, los íconos y agrega permisos/servicios al AndroidManifest.
   Si algo no calza, falla con un mensaje claro en vez de generar un APK sin alarma. */
const fs = require('fs');
const path = require('path');

const PKG = 'cl.goku.tracker';
const root = process.cwd();
const androidDir = path.join(root, 'android');
const javaDir = path.join(androidDir, 'app/src/main/java', ...PKG.split('.'));
const resDir = path.join(androidDir, 'app/src/main/res');
const manifestPath = path.join(androidDir, 'app/src/main/AndroidManifest.xml');
const overlay = path.join(root, 'android-overlay');

function fail(msg) { console.error('ERROR en patch-android: ' + msg); process.exit(1); }
function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    const a = path.join(from, e.name), b = path.join(to, e.name);
    if (e.isDirectory()) copyDir(a, b); else fs.copyFileSync(a, b);
  }
}

if (!fs.existsSync(manifestPath)) fail('no existe ' + manifestPath + ' (¿falló `npx cap add android`?)');
if (!fs.existsSync(javaDir)) fail('no existe la carpeta Java ' + javaDir + ' (el appId de capacitor.config.json debe ser ' + PKG + ')');

// 1) Código Java de la alarma (reemplaza MainActivity.java)
for (const f of fs.readdirSync(path.join(overlay, 'java'))) {
  fs.copyFileSync(path.join(overlay, 'java', f), path.join(javaDir, f));
  console.log('Java:', f);
}

// 2) Íconos propios (se elimina el ícono adaptable para que se use el nuestro)
copyDir(path.join(overlay, 'res'), resDir);
fs.rmSync(path.join(resDir, 'mipmap-anydpi-v26'), { recursive: true, force: true });
console.log('Íconos copiados');

// 3) AndroidManifest
let m = fs.readFileSync(manifestPath, 'utf8');
const perms = [
  'android.permission.POST_NOTIFICATIONS',
  'android.permission.USE_FULL_SCREEN_INTENT',
  'android.permission.FOREGROUND_SERVICE',
  'android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK',
  'android.permission.RECEIVE_BOOT_COMPLETED',
  'android.permission.WAKE_LOCK',
  'android.permission.VIBRATE',
  'android.permission.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS'
];
const permXml = perms.filter(p => !m.includes(p)).map(p => `    <uses-permission android:name="${p}" />`).join('\n');
if (!m.includes('<application')) fail('el manifest no tiene <application>');
m = m.replace('<application', permXml + '\n\n    <application');

const comps = `
        <receiver android:name=".AlarmReceiver" android:exported="false" />
        <receiver android:name=".BootReceiver" android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.BOOT_COMPLETED" />
                <action android:name="android.intent.action.MY_PACKAGE_REPLACED" />
                <action android:name="android.intent.action.TIME_SET" />
                <action android:name="android.intent.action.TIMEZONE_CHANGED" />
            </intent-filter>
        </receiver>
        <service android:name=".AlarmService" android:exported="false" android:foregroundServiceType="mediaPlayback" />
`;
if (!m.includes('</application>')) fail('el manifest no tiene </application>');
m = m.replace('</application>', comps + '    </application>');
fs.writeFileSync(manifestPath, m);

// Comprobaciones finales
const check = fs.readFileSync(manifestPath, 'utf8');
for (const needle of ['.AlarmReceiver', '.AlarmService', '.BootReceiver', 'USE_FULL_SCREEN_INTENT', 'android:name=".MainActivity"']) {
  if (!check.includes(needle)) fail('falta en el manifest: ' + needle);
}
console.log('AndroidManifest actualizado ✔');
