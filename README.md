# Impulso — Incentivador Pessoal (Web & Android APK)

Aplicativo mobile-first 100% offline construído com React, TypeScript, Vite, Tailwind CSS e Capacitor. Transforma metas diárias em uma rotina clara com calendário rápido, gráficos de constância e notificações personalizadas ao longo do dia.

## Funcionalidades Principais

- **Rotina Diária (`Hoje`)**: Calendário rápido dos últimos 7 dias no topo e lista de metas do dia com progresso circular (`%` e `x/y`), conclusão rápida e controles `- / +` otimizados para toque (`44px × 44px`).
- **Metas Recorrentes (`Metas`)**: Crie metas diárias independentes de data limite, acompanhe em quais datas cada meta foi concluída e navegue com scroll infinito em blocos de 10 itens com animação de carregamento.
- **Evolução (`Evolução`)**: Resumo de sequência (*streak*), progresso diário e gráfico interativo de ritmo dos últimos 7 ou 14 dias.
- **Notificações Personalizadas (`Ajustes`)**: Escolha entre 3 tons motivacionais (*Direto e encorajador*, *Treinador* ou *Calmo e reflexivo*), programe horários com scroll infinito e dispare notificações na Web ou via Local Notifications no Android.
- **100% Offline e Portátil**: Persistência principal em `IndexedDB` com espelhamento e fallback automático em `localStorage`, exportação/importação `.json` (mesclar ou substituir), relatório `.csv`, compartilhamento nativo no Android e fallback de copiar/colar JSON em texto.
- **Área Segura Nativa Android 15/16+ (Edge-to-Edge)**: `MainActivity.java` configurado com `WindowCompat` e `ViewCompat.setOnApplyWindowInsetsListener` combinados com `env(safe-area-inset-*)` no CSS para proteção contra barras do sistema, recorte de câmera e teclado virtual sem duplicar margens.

## Como Rodar Localmente

### Pré-requisitos
- Node.js 22+
- npm

### Instalação e Execução (Web)
```bash
npm install --legacy-peer-deps
npm run dev
```
O aplicativo estará disponível em `http://localhost:3000`.

### Build de Produção e Sincronização Android
```bash
npm run build
npm run android:sync
npm run android:open
```

Para instruções detalhadas de geração e download do APK pelo GitHub Actions ou localmente, consulte [BUILD_APK.md](./BUILD_APK.md).
