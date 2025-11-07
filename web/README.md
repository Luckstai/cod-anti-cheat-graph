# AntiCheat Graph Studio

Painel administrativo para sistema anti-cheat com análise de grafos Neo4j para Call of Duty.

## 🚀 Tecnologias

- **React 18** + **TypeScript**
- **Vite** - Build tool e dev server
- **Tailwind CSS** - Estilização com design system
- **shadcn/ui** - Componentes UI
- **Recharts** - Visualização de dados
- **React Router** - Navegação
- **Lucide React** - Ícones

## 📦 Instalação

```bash
# Instalar dependências
npm install

# Executar em desenvolvimento
npm run dev

# Build para produção
npm run build

# Preview da build
npm run preview
```

## 🎨 Estrutura do Projeto

```
src/
├── components/
│   ├── Layout/          # Sidebar, Topbar, AppLayout
│   ├── Dashboard/       # MetricCard, TrendChart, HeatmapCard
│   └── ui/              # Componentes shadcn/ui
├── pages/
│   ├── Dashboard.tsx    # Página principal com métricas
│   ├── HistoricalConfig.tsx  # Configuração de seed
│   ├── RealtimeSimulation.tsx  # Simulação tempo real
│   ├── QueryLibrary.tsx  # Biblioteca de queries Cypher
│   ├── EntityMonitor.tsx  # Monitor de entidades
│   └── LogsMetrics.tsx   # Logs e performance
├── data/
│   └── mockData.ts      # Dados sintéticos para demo
└── hooks/               # Custom hooks
```

## 🎯 Funcionalidades

### Dashboard

- Métricas em cards (suspeitos ativos, bans, variação de localização)
- Gráfico de linha para tendência de suspeitos
- Heatmap de concentração por região
- Top 5 queries mais executadas

### Configuração Histórica

- Formulário com tabs (Volume, Distribuição, Regras)
- Controles com sliders e inputs
- Preview do JSON de configuração
- Botões para gerar prévia e aplicar seed

### Simulação Tempo Real

- Stepper de fases (Pré-partida, In-Match, Pós-partida)
- Controle de intensidade de cheat
- Feed de eventos em tempo real
- Gráfico de pizza para distribuição de eventos

### Biblioteca de Consultas

- Tabela de queries salvas
- Modal para visualizar/editar Cypher
- Copiar para clipboard
- Executar queries (mock)

### Monitor de Entidades

- Tabs para diferentes tipos (Jogadores, Times, Plataformas, Regiões)
- Tabela com filtros
- Card lateral com detalhes da entidade selecionada

### Logs & Métricas

- Console de logs com níveis (info, warning, error)
- Gráfico de barras para eventos por tipo
- Estatísticas de performance

## 🎨 Design System

O projeto usa um tema dark cyberpunk com destaques neon:

- **Primary**: Cyan neon (`hsl(190 100% 50%)`)
- **Secondary**: Roxo neon (`hsl(270 70% 60%)`)
- **Background**: Dark navy (`hsl(220 25% 6%)`)
- **Tipografia**: Inter

Todas as cores e estilos são definidos em `src/index.css` e `tailwind.config.ts` usando semantic tokens HSL.

## 🔮 Próximos Passos

- [ ] Integração real com Neo4j
- [ ] WebSocket para eventos em tempo real
- [ ] Autenticação e permissões
- [ ] Mais visualizações de grafo
- [ ] Export de relatórios

## 📝 Notas

Este projeto está configurado com dados mock para demonstração. Para conectar ao Neo4j:

1. Configure as variáveis de ambiente
2. Implemente o hook `useNeo4jClient` em `src/hooks/`
3. Substitua os dados mock pelas queries reais

---

Desenvolvido com ⚡ usando Lovable
