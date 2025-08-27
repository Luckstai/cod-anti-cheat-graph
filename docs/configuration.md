# Configurações do Projeto

## 🎯 **Configurações de Ambiente**

### **Desenvolvimento (Padrão)**

```env
NODE_ENV=development
```

### **Produção**

```env
NODE_ENV=production
```

## 📊 **Volumes de Dados**

### **Desenvolvimento (Rápido)**

- **Players**: 100
- **Matches**: 50
- **Período**: 7 dias
- **Tempo de seed**: ~30 segundos

### **Produção (Completo)**

- **Players**: 2000
- **Matches**: 500
- **Período**: 30 dias
- **Tempo de seed**: ~5 minutos

## 🔧 **Configurações do GDS**

### **Memória e Performance**

```env
GDS_MAX_MEMORY=2G
GDS_ESTIMATION_RESTRICTED=true
```

### **Algoritmo PageRank**

```env
PAGERANK_MAX_ITERATIONS=20
PAGERANK_DAMPING_FACTOR=0.85
PAGERANK_WRITE_PROPERTY=influencePagerank
PAGERANK_WEIGHT_PROPERTY=strength
```

## 🚀 **Como Usar**

### **1. Desenvolvimento Rápido**

```bash
# Configuração padrão (desenvolvimento)
npm run seed:neo4j
npm run gds:influence-projection
npm run gds:influence-algorithm
```

### **2. Produção Completa**

```bash
# Definir variáveis de ambiente
export NODE_ENV=production

# Executar seed
npm run seed:neo4j
```

### **3. Configuração Personalizada**

```bash
# Definir volumes específicos
export TOTAL_PLAYERS=500
export TOTAL_MATCHES=100
export TIME_SPAN_DAYS=14

# Executar
npm run seed:neo4j
```

## 📈 **Comparação de Performance**

| Configuração | Players | Matches | Tempo Seed | Tempo Projeção | Tempo Algoritmo |
| ------------ | ------- | ------- | ---------- | -------------- | --------------- |
| Dev (100p)   | 100     | 50      | ~30s       | ~5s            | ~2s             |
| Dev (500p)   | 500     | 100     | ~2min      | ~15s           | ~5s             |
| Prod (2000p) | 2000    | 500     | ~5min      | ~1min          | ~20s            |

## 🎯 **Recomendações**

### **Para Desenvolvimento**

- Use configuração de desenvolvimento
- Teste com 100-500 players
- Foque em funcionalidade, não volume

### **Para Produção**

- Use configuração de produção
- Teste com 2000+ players
- Monitore memória e performance

### **Para Testes**

- Use volumes intermediários (500 players)
- Balanceie velocidade e realismo
