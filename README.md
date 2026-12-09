# Impulso — Incentivador Pessoal (Web & Android APK)

Aplicativo mobile-first 100% offline construído com React, TypeScript, Vite, Tailwind CSS e Capacitor. Transforma metas pessoais em uma rotina diária calculada por prazo, mostra exatamente o quanto falta com gráficos motivacionais e envia lembretes personalizados ao longo do dia.

## Funcionalidades Principais

- **Rotina Diária Automática e Editável (`Hoje`)**: Ao cadastrar uma meta com alvo e prazo, o aplicativo calcula a cota diária sugerida e cria blocos editáveis na rotina, com calendário rápido de 7 dias e controles `- / +` otimizados para toque.
- **Gestão de Metas e "Quanto Falta" (`Metas`)**: Acompanhe exatamente quantas unidades e quantos dias faltam para cada objetivo, com filtros por status e paginação de 5 itens por página.
- **Gráficos Motivacionais (`Evolução`)**: Anel de progresso global, gráfico de ritmo diário (7 ou 14 dias), comparativo de progresso vs. restante por meta e histórico paginado de marcos.
- **Notificações Personalizadas (`Ajustes`)**: Escolha entre 3 tons motivacionais (*Direto e encorajador*, *Treinador* ou *Calmo e reflexivo*), programe horários por dia da semana e dispare notificações reais (Web Notifications na Web e Local Notifications nativas no Android).
- **3 Temas Visuais**: Escuro de alto contraste (padrão), Claro e Colorido.
- **100% Offline e Portátil**: Persistência principal em `IndexedDB` com espelhamento e fallback automático em `localStorage`, além de exportação/importação `.json` (mesclar ou substituir), relatório `.csv`, compartilhamento nativo no Android e fallback de copiar/colar JSON em texto.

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

### Build de Produção
```bash
npm run build
npm run preview
```

### Sincronização com Android (Capacitor)
```bash
npm run android:sync
npm run android:open
```

Para instruções detalhadas de geração e download do APK via GitHub Actions ou localmente, consulte [BUILD_APK.md](./BUILD_APK.md).
