# Cacife para Android

Este projeto reaproveita a interface React/Vite do protótipo e prepara o empacotamento Android com Capacitor 8. O protótipo original permanece separado em `Importar-Prototipo-com-Pix-logo-Lunes-corrigida`.

## Estado atual

- Identidade exibida: Cacife, por Lunes Studio.
- Interface mobile e fluxos de protótipo reaproveitados.
- Dados demonstrativos salvos localmente no navegador/WebView.
- Projeto Android configurado para Capacitor, ainda sem a pasta nativa `android/`.

## Preparar Android

1. Instale as dependências com `pnpm install`.
2. Crie a plataforma nativa uma vez com `pnpm android:add`.
3. Atualize os arquivos nativos após mudanças web com `pnpm android:sync`.
4. Abra o projeto no Android Studio com `pnpm android:open`.

O Capacitor 8 requer Node.js 22 ou superior, Android Studio compatível e Android SDK. A instalação do app no aparelho/emulador depende dessas ferramentas.

## Limite deste estágio

Os dados são demonstrativos e o armazenamento atual usa `localStorage`. Antes de usar dados financeiros reais, o modelo local, a proteção dos dados e a estratégia de backup precisam ser definidos.
