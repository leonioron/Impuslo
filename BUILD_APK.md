# Como Gerar e Baixar o APK do Impulso

Este projeto está configurado com **Capacitor** e **GitHub Actions** para gerar o arquivo `.apk` instalável no Android sem precisar instalar o Android Studio no seu computador.

---

## Opção 1: Gerar e Baixar pelo GitHub Actions (Recomendado)

1. Suba o repositório para o GitHub na branch `main` ou `master`.
2. Sempre que houver um `push` em `main`/`master`, o workflow **Build Android APK** (`.github/workflows/build-apk.yml`) será executado automaticamente.
3. Você também pode disparar manualmente a qualquer momento:
   - Acesse a aba **Actions** no repositório do GitHub.
   - Selecione **Build Android APK** no menu lateral esquerdo.
   - Clique em **Run workflow** e confirme.
4. Aguarde a conclusão da execução (normalmente de 3 a 6 minutos).
5. Ao finalizar, role até a seção **Artifacts** na parte inferior da execução e clique em **impulso-debug-apk** para baixar o `.zip`.
6. Extraia o arquivo `app-debug.apk`, envie para o seu celular Android e toque nele para instalar (habilite *Instalar apps desconhecidos* se o Android solicitar).

### O que o pipeline já resolve automaticamente
- Usa **Node 22** e **Java 21 (Temurin)**.
- Aceita automaticamente as licenças do Android SDK pré-instalado no runner.
- Redireciona consultas ao Maven Central para o espelho do Google (`https://maven-central.storage-download.googleapis.com/maven2/`) via `init.d` do Gradle e `android/build.gradle`, prevenindo falhas `HTTP 429`.
- Compila o bundle Web (`npm run build`), sincroniza o projeto Capacitor (`npx cap sync android`) e executa `./gradlew assembleDebug --no-daemon --max-workers=2`.

---

## Opção 2: Gerar o APK Localmente

### Pré-requisitos
- Node.js 22+
- JDK 21
- Android SDK / Android Studio instalado

### Passos
```bash
# 1. Instalar dependências
npm install --legacy-peer-deps

# 2. Compilar o app Web e sincronizar com o projeto Android
npm run android:sync

# 3. Gerar o APK Debug pelo Gradle
cd android
./gradlew assembleDebug --no-daemon --max-workers=2
```

O APK será gerado em:
`android/app/build/outputs/apk/debug/app-debug.apk`

Se preferir abrir diretamente no Android Studio para assinar ou depurar no celular via USB:
```bash
npm run android:open
```
