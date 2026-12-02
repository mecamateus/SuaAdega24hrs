# 05 — Build, instalação e execução

## Instalar o APK no Android

1. No celular Android, abra o arquivo [`mobile/apk/SuaAdega24hrs.apk`](../../mobile/apk/SuaAdega24hrs.apk) do repositório (botão *Download* / *View raw* no GitHub) ou baixe o artefato **SuaAdega24hrs-apk** da execução mais recente do workflow **App Android (APK)** na aba *Actions*.
2. O Android pede para permitir a instalação de "fontes desconhecidas" para o navegador ou o gerenciador de arquivos. Permita só para essa instalação.
3. Abra o app **SuaAdega24hrs**.

O APK contém as arquiteturas **arm64-v8a** (praticamente todos os celulares Android atuais) e **x86_64** (emuladores e Chromebooks). Ele é assinado com a chave de depuração do projeto: serve para demonstração e testes. Para publicar na Play Store, gera-se um **AAB** assinado com chave de upload (`eas build --platform android --profile production` ou `./gradlew bundleRelease` com *keystore* própria).

A integridade do arquivo pode ser conferida com o SHA-256 publicado ao lado (`SuaAdega24hrs.apk.sha256`).

## Como o APK é gerado (CI/CD)

O workflow [`.github/workflows/android-apk.yml`](../../.github/workflows/android-apk.yml) roda a cada *push* em `mobile/`:

```mermaid
flowchart LR
  A["push em mobile/**"] --> B["Lint, tipos e<br/>12 testes unitários"]
  B -->|passou| C["expo prebuild<br/>(gera o projeto Android)"]
  C --> D["Gradle assembleRelease<br/>(Hermes, arm64 + x86_64)"]
  D --> E["APK no repositório<br/>mobile/apk/ + artefato"]
  D --> F["Emulador Android 14<br/>+ Maestro (testes de sistema)"]
  F --> G["Capturas de tela e relatório<br/>docs/mobile/img/emulador"]
```

As pastas `android/` e `ios/` **não** ficam no repositório: são geradas a cada build a partir do `app.json` (*Continuous Native Generation*). Permissões, ícone adaptativo, tela de abertura e plugins nativos (câmera, cofre seguro) estão todos no `app.json`.

## Rodar em desenvolvimento

```bash
cd mobile
npm install
npx expo start          # abre o servidor; leia o QR com o app "Expo Go" ou rode num emulador
npx expo run:android    # build de desenvolvimento num emulador/celular Android (precisa do Android Studio)
npx expo run:ios        # idem para iOS (precisa de um Mac com Xcode)
```

Verificações (as mesmas do CI):

```bash
npx tsc --noEmit        # tipos
npx expo lint           # lint
npm test                # testes unitários
maestro test .maestro   # testes de sistema (com emulador aberto e o app instalado)
```

## iOS

O código é o mesmo e já segue os padrões de iOS: abas nativas com SF Symbols, folha (*sheet*) para escolher filial, *action sheet* para confirmar cancelamento, gesto de voltar pela borda, `UISwitch`, áreas seguras do notch e Dynamic Island. O `app.json` já define `bundleIdentifier` (`br.com.suaadega24hrs.app`) e a mensagem de permissão da câmera (`NSCameraUsageDescription`).

Para gerar o `.ipa` é preciso compilar num Mac com Xcode ou na nuvem com o EAS Build (`npx eas-cli build --platform ios`), com uma conta Apple Developer. Por isso o repositório entrega só o APK de Android.

## Ambientes

O app aponta para a demonstração publicada. Para outro ambiente, crie `mobile/.env`:

```bash
EXPO_PUBLIC_SITE_URL=https://seu-deploy.vercel.app
EXPO_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
EXPO_PUBLIC_SUPABASE_KEY=sb_publishable_...
EXPO_PUBLIC_TENANT_SLUG=loja-modelo
```

As variáveis `EXPO_PUBLIC_*` são embutidas no app no momento do build. Por isso só a chave **publicável** pode ir aí; a chave de servidor nunca.
