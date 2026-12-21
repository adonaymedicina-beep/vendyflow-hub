# App Android do Vendy360

Empacota o sistema (https://vendy360.com.br) como app instalável, sem barra de navegador.
Nenhuma tela é reescrita: o app abre o próprio sistema, então toda atualização publicada na Vercel
chega ao app na hora.

O build roda no GitHub (aba Actions → "App Android"): baixe o artefato `vendy360-android-apk`,
envie o `.apk` para o celular e instale (permitir "instalar apps desconhecidos").

Para a Play Store é preciso um build assinado (AAB) com a sua chave: ver o fim de `.github/workflows/android.yml`.
