# Track Pro · app Android

La app Android es la misma app web (`index.html` de la raíz) dentro de Capacitor 8, más el plugin
gratuito `@capgo/background-geolocation`, que sigue leyendo el GPS con la pantalla bloqueada
(servicio en primer plano con la notificación fija «Track Pro está grabando»).

- `copiar-web.js` copia la web a `www/` y mete Supabase y Leaflet dentro de la app (abre sin señal).
- En `index.html`, `NATIVE` decide: en la app usa el plugin; en el navegador, `watchPosition` como siempre.
- El APK publicado vive en `descargas/track-pro.apk` (GitHub Pages) y `descargas/android.json` dice el
  número de compilación; la app avisa cuando hay uno más nuevo.

## Compilar

Requiere JDK 21 y el Android SDK (platform 36).

```sh
cd nativa
npm ci
BUILD_NUMBER=2 npm run sync           # sube BUILD_NUMBER en cada versión
cd android
TP_KEYSTORE=/ruta/track-pro-release.jks TP_KEYSTORE_PASS=... BUILD_NUMBER=2 ./gradlew assembleRelease
cp app/build/outputs/apk/release/app-release.apk ../../descargas/track-pro.apk
# y actualiza descargas/android.json con el mismo número
```

El keystore de firma NO va en el repo. Hay que firmar siempre con el mismo, o el celular no deja
actualizar encima de la versión instalada.
