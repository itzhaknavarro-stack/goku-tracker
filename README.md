# Goku Tracker · Fase 1 (PWA)

Tracker de hábitos multi-mes + desafío matutino de metalurgia + podcasts con transcripción.
Es HTML, CSS y JS sin compilar: sirve tal cual para GitHub Pages y, en la Fase 2, para Capacitor.

## Estructura
```
index.html · manifest.webmanifest · sw.js
css/app.css
js/core.js               datos por fecha, migración v3→v4, economía por mes, respaldo
js/ui.js                 pantallas Hoy, Estadísticas y Progreso
js/challenge.js          quiz + reproductor con transcripción
js/content-questions.js  BANCO COMPARTIDO de preguntas (editable)
js/content-podcasts.js   transcripciones y vocabulario
media_extraida/          tus 25 archivos (archivo_1.png … archivo_25.mp4)
media/podcasts/          los 3 .m4a descargados de Notion (nombre exacto)
icons/
```

## Primer uso
1. Copia `media_extraida/` y los 3 audios.
2. Publica la carpeta (GitHub Pages) y abre la URL en Chrome del teléfono.
3. «Importar respaldo» → elige tu JSON de noviembre. Debe mostrar saldo $62.350 ✅.
4. Menú de Chrome → «Agregar a pantalla principal».

## Accesos directos
- `…/#desafio` abre la app y comienza el quiz (útil para la alarma).
- Mantén presionado el ícono instalado → «Desafío matutino».

## Al cambiar archivos
Sube el número de `VERSION` en `sw.js`; si no, el teléfono seguirá mostrando la versión guardada.
