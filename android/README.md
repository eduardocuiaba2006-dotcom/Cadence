# Cadence — Projeto Nativo Android (Capacitor)

Este diretório contém o projeto Android nativo (`com.cadence.planner`) gerado com o Capacitor, pronto para compilar em `.apk` e instalar no celular via **ADB** ou **Android Studio**.

## Pré-requisitos no seu computador
- **Node.js 20+**
- **Java JDK 21** e **Android SDK** (instalados automaticamente com o Android Studio)
- **ADB** (`adb devices` funcionando com Depuração USB ativada no celular)

## 1. Sincronizar a versão web mais recente para o Android
Na raiz do projeto:

```bash
npm install
# Opcional: aponte para a URL hospedada do servidor para usar o gerador de treinos com IA dentro do APK
# VITE_API_BASE_URL="https://sua-url-do-cadence.run.app" npm run android:sync
npm run android:sync
```

## 2. Compilar o APK e instalar via ADB (linha de comando)
```bash
cd android
./gradlew assembleDebug
adb install -r app/build/outputs/apk/debug/app-debug.apk
```

No Windows (PowerShell / CMD):
```powershell
cd android
.\gradlew.bat assembleDebug
adb install -r app\build\outputs\apk\debug\app-debug.apk
```

## 3. Ou abrir diretamente no Android Studio
```bash
npm run android:open
```
Clique em **Run ▶** com o seu celular Android conectado via USB.

## Alternativa instantânea sem cabo USB (PWA)
Você também pode abrir a URL do Cadence no **Chrome do Android** e tocar em **Instalar app** (ou no menu ⋮ → **Instalar aplicativo**) para adicioná-lo em tela cheia à tela inicial agora mesmo.
