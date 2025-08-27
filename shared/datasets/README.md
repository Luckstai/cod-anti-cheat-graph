# Shared Datasets

Esta pasta contém os datasets compartilhados entre PostgreSQL e Neo4j para garantir consistência nos dados.

## 📁 Estrutura

```
shared/datasets/
├── index.ts              # Exporta todos os datasets
├── platforms.ts          # Plataformas (PC, PS5, Xbox)
├── regions.ts            # Regiões do mundo
├── locations.ts          # Localizações geográficas
├── hardware.ts           # Configurações de hardware
├── softwaresVersions.ts  # Versões de software
├── perks.ts              # Perks/benefícios
├── perkPackages.ts       # Pacotes de perks
├── weapons.ts            # Armas do jogo
├── maps.ts               # Mapas do jogo
├── gameModes.ts          # Modos de jogo
├── teamSizeOptions.ts    # Opções de tamanho de equipe
├── gameModeTeamSizes.ts  # Relacionamentos game mode - team size
├── contracts.ts          # Contratos
├── mapContracts.ts       # Relacionamentos mapa - contrato
├── buyStations.ts        # Estações de compra
├── mapBuyStations.ts     # Relacionamentos mapa - buy station
├── lootBoxTypes.ts       # Tipos de loot box
├── lootBoxContents.ts    # Conteúdos de loot box
├── mapLootBoxes.ts       # Relacionamentos mapa - loot box
├── vehicles.ts           # Veículos
├── mapVehicles.ts        # Relacionamentos mapa - veículo
├── operators.ts          # Operadores
├── loadouts.ts           # Loadouts de armas
├── countries.ts          # Países
└── README.md            # Este arquivo
```

## 🔄 Como Usar

### PostgreSQL

```typescript
import {
    platforms,
    weapons,
    maps
    // ... outros datasets
} from '../../shared/datasets';
```

### Neo4j

```typescript
import {
    platforms,
    weapons,
    maps
    // ... outros datasets
} from '../../shared/datasets';
```

## ✅ Benefícios

1. **Consistência**: Mesmos dados para ambos os bancos
2. **Manutenibilidade**: Um local para atualizar dados
3. **Reutilização**: Evita duplicação de código
4. **Versionamento**: Controle centralizado de dados

## 🔄 Migração Concluída

✅ **Arquivos movidos**: Todos os datasets de `prisma/seeds-postgres/datasets/` para `shared/datasets/`
✅ **Imports atualizados**: `prisma/seeds-postgres/seed.ts` atualizado para usar datasets compartilhados
✅ **Índice criado**: `shared/datasets/index.ts` para facilitar imports
✅ **Compatibilidade**: `demoSeed.ts` não foi afetado (usa Prisma diretamente)

## 🚀 Próximos Passos

1. ✅ Atualizar scripts Neo4j para usar datasets compartilhados
2. Implementar validação de dados
3. Adicionar mais datasets conforme necessário
