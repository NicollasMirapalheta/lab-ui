# InteractiveGlobe — Plano de Melhorias

> Avaliação técnica das sugestões recebidas, com decisão de aprovação/rejeição e plano de implementação faseado.
>
> Componente alvo: `src/components/demos/interactive-globe/InteractiveGlobe.tsx`
> Criado em: 2026-02-26 | Última revisão: 2026-02-27

---

## Legenda de Decisão

| Símbolo | Significado |
|---------|-------------|
| ✅ APROVADO | Será implementado |
| ❌ REJEITADO | Descartado com justificativa |
| 🔁 CONDICIONAL | Aprovado com escopo reduzido ou pré-condição |

---

## 1. Avaliação por Categoria

### 1.1 Design Visual e Estética

| Sugestão | Decisão | Justificativa |
|---|---|---|
| `getLandShade` — variação de luminosidade por longitude | ❌ REJEITADO | Requer importar `d3-color` (nova dependência). A função usa `d3.rgb().brighter()` mas o projeto só importa `d3-geo`. O ganho visual não justifica o acoplamento extra e o custo por frame de cálculo de centróide. |
| Labels com `fillRect` semi-transparente atrás do texto | ✅ APROVADO | Melhoria direta de legibilidade. O `shadowBlur` atual é visualmente inconsistente entre navegadores. Impacto alto, risco zero. |
| Gradiente dinâmico que acompanha a rotação | ✅ APROVADO | A rotação já está em `rotationRef.current[0]`. Substituir os offsets fixos (`width * 0.08`) por valores calculados a partir do ângulo é uma mudança de 3 linhas com ganho visual perceptível. |
| Reposicionar legenda dentro do canvas (`bottom-4 right-4`) | ✅ APROVADO | O posicionamento atual `right-[-130px]` é frágil e será cortado em containers com `overflow: hidden`. Esta é uma correção de bug de layout, não apenas estética. |

---

### 1.2 Geometria e Renderização

| Sugestão | Decisão | Justificativa |
|---|---|---|
| Upgrade de `countries-110m.json` para `countries-50m.json` | ❌ REJEITADO | O arquivo 50m tem ~3× o tamanho (≈250 KB vs ≈85 KB). Em um lab de demos carregado no cliente, isso penaliza TTI sem justificativa funcional. O 110m é mais do que suficiente para a escala de exibição usada (max 500px). |
| Dirty flags para otimizar redraw | 🔁 CONDICIONAL | Aprovado somente para o modo `default` com `autoRotate=false`. No modo `live-attack` e em qualquer modo com `autoRotate=true`, o `rotationRef` muda todo frame de qualquer forma — o dirty flag não eliminaria nenhum redraw. Implementar com verificação de `autoRotate && !dragRef.current.isDragging`. |
| Easing (`easeCubicInOut`) nas transições de waypoint | ✅ APROVADO | A `d3-ease` já faz parte do ecossistema d3 e é dependência transitiva existente no projeto. O movimento linear atual para nos waypoints é brusco. Adiciona polish perceptível. |
| Antialiasing (`imageSmoothingEnabled`) nos arcos | ❌ REJEITADO | `imageSmoothingEnabled` controla interpolação de imagens em `drawImage()`, **não** afeta renderização de paths do Canvas 2D. Paths já são sempre anti-aliased pelo navegador. A sugestão está tecnicamente equivocada para este caso de uso. |

---

### 1.3 Interatividade e UX

| Sugestão | Decisão | Justificativa |
|---|---|---|
| Zoom com scroll (`wheel`) e pinch | ✅ APROVADO | Feature esperada em qualquer globo 3D. O `scaleRef` é simples de integrar na projeção via `.scale(baseScale * scaleRef.current)`. Prevenir `e.preventDefault()` no evento `wheel` para não conflitar com scroll da página. |
| Inércia/momentum no drag | ✅ APROVADO | Transforma a sensação de interação de "travado" para "físico". O decay de 0.95 proposto é razoável. Integrar no `handleDragEnd` existente. |
| Hover state nos marcadores (cursor pointer) | ✅ APROVADO | Impacto alto em UX. Implementar hit-test no evento `mousemove` existente. O `isVisible()` já existe como guard. Usar `useState` para o marcador hovered e recalcular posição do tooltip. |
| Navegação por teclado (setas + `+`/`-`) | ✅ APROVADO | Baixo esforço, melhoria de acessibilidade real. Adicionar `tabIndex={0}` no container e `focus` handler. |

---

### 1.4 Funcionalidades dos Marcadores

| Sugestão | Decisão | Justificativa |
|---|---|---|
| Tamanho do marcador baseado em `attackCount` | ✅ APROVADO | A prop `attackCount` existe no tipo `AttackOrigin` mas é completamente ignorada visualmente. Esta é uma inconsistência da API atual. `Math.min(3.5 + Math.log(count + 1) * 1.5, 10)` é uma escala logarítmica sensata. |
| Sistema de clusterização | ❌ REJEITADO | O demo usa no máximo 8–10 marcadores fixos. Clusterização só se justifica com >30 marcadores dinâmicos. Adiciona ~60 linhas de lógica para zero ganho prático no contexto atual. Reavaliar se o componente evoluir para dados em tempo real. |
| Tooltip rico ao hover (overlay HTML) | ✅ APROVADO | Maior impacto de UX desta lista. Reusar o estado `hoveredMarker` do item de hover acima. O overlay HTML (não canvas) é o approach correto: mais fácil de estilizar e acessível. |
| Label collision detection | ✅ APROVADO | Com 8 marcadores visíveis simultaneamente no mesmo hemisfério, sobreposição de labels é um problema real (ex.: Beijing e Seoul estão próximos). A implementação com array de bounding boxes por frame é O(n²) mas n é pequeno (<20). |

---

### 1.5 Detalhes de Polimento

| Sugestão | Decisão | Justificativa |
|---|---|---|
| Splash/shockwave ao arco completar trajetória | ✅ APROVADO | Microinteração de alto impacto visual. O `splashesRef` com remoção por idade é o padrão correto. Duração de 400ms. Não requer nenhuma dependência nova. |
| Loading state durante import do atlas | ✅ APROVADO | O componente atualmente renderiza um canvas vazio por ~100–300ms. Um spinner centralizado é o mínimo de polish esperado. Baixíssimo esforço. |
| `aria-label` dinâmico no `<canvas>` | ✅ APROVADO | Trivial de implementar, correto semanticamente. O `role="img"` + `aria-label` é o padrão para canvas inacessível por natureza. |
| Truncar labels longos | ✅ APROVADO | Defensive programming válido. A função `truncateLabel` deve medir com `ctx.measureText()` pois a largura varia por fonte. |
| Validação de coordenadas (`isValidCoordinate`) | ✅ APROVADO | Evita projeções para `[NaN, NaN]` que causam `ctx.arc(NaN, NaN, ...)` — silencioso mas produz artefatos no canvas. |
| Formas geométricas alternativas para daltonismo | ❌ REJEITADO | O sistema de `drawThreatMarker` com polígonos parametrizados adiciona complexidade de renderização significativa. O mapa de `THREAT_SHAPES` está correto conceitualmente, mas a implementação de renderização de polígonos arbitrários no canvas requer mais cuidado (ex.: `critical` como triângulo não ficaria visível em 3.5px). Reavaliar se houver requisito explícito de acessibilidade cromática. |

---

## 2. Plano de Implementação

### Fase 1 — Correções e Alto Impacto ✅ CONCLUÍDA (2026-02-27)

> Mudanças que corrigem problemas existentes ou entregam valor desproporcional ao esforço.

| # | O que fazer | Arquivo(s) | Complexidade | Status |
|---|---|---|---|---|
| 1.1 | Reposicionar legenda para `absolute bottom-4 right-4` dentro do container | `InteractiveGlobe.tsx` | Baixa | ✅ |
| 1.2 | Adicionar loading state com spinner durante import do atlas | `InteractiveGlobe.tsx` | Baixa | ✅ |
| 1.3 | Adicionar `aria-label` dinâmico + `role="img"` no `<canvas>` | `InteractiveGlobe.tsx` | Baixa | ✅ |
| 1.4 | Validação de coordenadas antes de processar marcadores/ataques | `InteractiveGlobe.tsx` | Baixa | ✅ |
| 1.5 | Zoom com scroll (wheel) — `scaleRef` integrado na projeção | `InteractiveGlobe.tsx` | Média | ✅ |
| 1.6 | `attackCount` → tamanho logarítmico do marcador de origem | `InteractiveGlobe.tsx` | Baixa | ✅ |

---

### Fase 2 — Interação e Visualização ✅ CONCLUÍDA (2026-02-27)

> Melhorias que elevam a qualidade da interação e riqueza de informação.

| # | O que fazer | Arquivo(s) | Complexidade | Status |
|---|---|---|---|---|
| 2.1 | Inércia no drag (velocityRef + decay loop no handleDragEnd) | `InteractiveGlobe.tsx` | Média | ✅ |
| 2.2 | Hover state nos marcadores + cursor pointer | `InteractiveGlobe.tsx` | Média | ✅ |
| 2.3 | Tooltip HTML rico (overlay absoluto com useState para posição + dados) | `InteractiveGlobe.tsx` | Média | ✅ |
| 2.4 | Gradiente dinâmico do oceano respondendo à rotação | `InteractiveGlobe.tsx` | Baixa | ✅ |
| 2.5 | Labels com `fillRect` semi-transparente (substituir shadowBlur) | `InteractiveGlobe.tsx` | Baixa | ✅ |
| 2.6 | Label collision detection (bounding box array por frame) | `InteractiveGlobe.tsx` | Média | ✅ |
| 2.7 | Easing `easeCubicInOut` nas transições de waypoint | `InteractiveGlobe.tsx` | Baixa | ✅ |

---

### Fase 3 — Polimento Final ✅ CONCLUÍDA (2026-02-27)

> Microinterações e refinamentos que completam a experiência.

| # | O que fazer | Arquivo(s) | Complexidade | Status |
|---|---|---|---|---|
| 3.1 | Splash/shockwave ao arco completar 95% da trajetória | `InteractiveGlobe.tsx` | Média | ✅ |
| 3.2 | Navegação por teclado (setas + `+`/`-` para zoom) | `InteractiveGlobe.tsx` | Baixa | ✅ |
| 3.3 | Truncar labels longos com `ctx.measureText()` | `InteractiveGlobe.tsx` | Baixa | ✅ |
| 3.4 | Dirty flag para `autoRotate=false` sem drag (evitar redraw desnecessário) | `InteractiveGlobe.tsx` | Baixa | ✅ |

---

### Fase 4 — Performance do Loop de Rendering 🔴 PENDENTE

> Itens identificados na revisão pós-implementação (2026-02-27). Dois deles são críticos e causam trabalho redundante em todos os frames.

| # | Problema | Solução | Impacto | Complexidade |
|---|---|---|---|---|
| 4.1 | `topojson.feature()` e `.mesh()` são chamados dentro de `draw()`, recalculando objetos estáticos a **60 fps** | Mover para um `useEffect` acionado quando `worldRef` é populado; armazenar em refs `landRef` e `bordersRef` | 🔴 Alto — elimina alocação de objetos GeoJSON a cada frame | Baixa |
| 4.2 | `geoInterpolate()` e o array de 81 pontos do great-circle são recriados por ataque por frame. Com 8 ataques = ~650 interpolações desnecessárias/frame | Cache em `arcGeoDataRef: Map<string, { interpolate, gcPoints }>` atualizado quando a prop `attacks` mudar | 🔴 Alto — elimina o maior hotspot de CPU do modo `live-attack` | Baixa |
| 4.3 | `d3geo.geoGraticule()()` — o graticule é estático mas recriado a cada frame | Calcular uma vez em um ref após o atlas carregar | 🟡 Médio | Baixa |
| 4.4 | Três instâncias de `<InteractiveGlobe>` na mesma página executam `import("world-atlas/...")` independentemente. O módulo é deduplicado pelo bundler, mas o wrapping/parsing ocorre em cada instância | Criar `lib/worldAtlas.ts` com cache memoizado: `let cache: WorldAtlas \| null = null` | 🟡 Médio — TTI da segunda e terceira instância cai para zero | Baixa |

---

### Fase 5 — Correções de Bugs Pontuais 🟡 PENDENTE

> Problemas de comportamento identificados na revisão. Nenhum é bloqueante, mas afetam corretude ou acessibilidade.

| # | Problema | Solução | Impacto |
|---|---|---|---|
| 5.1 | `aria-label` lê `attacksRef.current.length` em render — como é ref (não state), o valor é o da inicialização e não atualiza quando a prop `attacks` muda | Usar `attacks.length` diretamente (a prop) | 🟡 Semântica incorreta |
| 5.2 | `import("world-atlas/...")` sem `.catch` — se falhar, `isLoading` fica `true` para sempre e o componente exibe o spinner eternamente | Adicionar `.catch(() => setIsLoading(false))` | 🟡 Sem feedback de erro |
| 5.3 | Tooltip pode sair do container em marcadores próximos às bordas do canvas — `top: y - 10` com `-translate-y-full` ultrapassa o topo | Clampar `x` e inverter direção do tooltip quando `y < 80` | 🟢 UX |
| 5.4 | `focus:outline-none` remove o indicador de foco visual sem substituto — quem navega por teclado não vê qual elemento está ativo | Substituir por `focus-visible:ring-2 focus-visible:ring-blue-500` | 🟢 Acessibilidade |
| 5.5 | O loop `requestAnimationFrame` continua rodando quando a aba está em background, consumindo CPU desnecessariamente | Pausar/retomar RAF com `document.addEventListener("visibilitychange", ...)` no mesmo `useEffect` do loop | 🟢 Performance passiva |
| 5.6 | `arcPrevTRef` é indexado pela posição no array `attacks`. Se o array mudar de ordem ou tamanho, os índices ficam errados e splashes disparam no marcador errado | Substituir por `Map<string, number>` com chave `"${lat},${lon}"` | 🟢 Corretude |

---

### Fase 6 — Modularização para Portabilidade 🔵 PLANEJADO

> O componente tem 956 linhas com lógica de rotação, drag, zoom, hover, teclado, canvas e JSX concentrados em um único arquivo. Para ser reutilizável em múltiplos projetos sem copiar um monólito, ele precisa ser desmembrado em unidades coesas e independentes.

#### Estrutura de diretório alvo

```
src/components/demos/interactive-globe/
│
├── index.ts                          ← re-exporta a API pública (InteractiveGlobe, tipos, DEFAULT_WAYPOINTS)
├── InteractiveGlobe.tsx              ← orquestrador fino (~120 linhas): monta hooks + JSX
│
├── types.ts                          ← todos os tipos e interfaces exportados
│                                         (GlobeMarker, AttackOrigin, GlobeMode, etc.)
├── constants.ts                      ← THREAT_COLORS, ARC_POINTS, DEFAULT_WAYPOINTS,
│                                         DEFAULT_DESTINATION, ROTATE_SPEED_DEFAULT
│
├── hooks/
│   ├── useGlobeInteraction.ts        ← drag (versor) + inércia + velocityRef
│   ├── useGlobeRotation.ts           ← waypoints + autoRotate + pauseUntil + easeCubicInOut
│   ├── useGlobeZoom.ts               ← wheel event + keyboard +/-
│   └── useGlobeHover.ts              ← hit-test mousemove → HoveredMarkerInfo state
│
├── lib/
│   ├── worldAtlas.ts                 ← singleton: `getWorldAtlas(): Promise<WorldAtlas>`
│   ├── geo.ts                        ← isVisible, isValidCoordinate, getMarkerRadius, buildProjection
│   └── draw/
│       ├── drawHelpers.ts            ← drawLabelWithBg, drawLabelAutoPlace, truncateText (sem duplicação)
│       ├── drawDefault.ts            ← renderização do modo "default" (markers)
│       └── drawLiveAttack.ts         ← renderização do modo "live-attack" (arcos, splashes, destino)
│
└── ui/
    ├── GlobeTooltip.tsx              ← overlay HTML do tooltip (recebe HoveredMarkerInfo)
    ├── GlobeLegend.tsx               ← legenda de ameaças (recebe THREAT_COLORS)
    └── GlobeSpinner.tsx              ← spinner de loading
```

#### Por que essa estrutura é portável

| Critério | Como atende |
|---|---|
| **Copiar é mover um único diretório** | Toda lógica do globo vive em `interactive-globe/` — não há imports externos ao diretório além de libs (`d3-geo`, `versor`, `topojson-client`) |
| **Sem acoplamento com Next.js** | Nenhum hook ou componente usa `next/router`, `next/image` ou APIs específicas de framework |
| **`index.ts` define a API pública** | O consumidor importa de `@/components/interactive-globe` sem conhecer a estrutura interna |
| **Hooks são testáveis isoladamente** | `useGlobeInteraction`, `useGlobeZoom` etc. podem ser testados com `renderHook` sem montar o canvas |
| **Sub-componentes de UI são trocáveis** | `GlobeTooltip` e `GlobeLegend` aceitam props puras — quem importar pode substituir por sua versão de design |
| **Singleton do atlas é transparente** | `worldAtlas.ts` expõe `getWorldAtlas()` — funciona em qualquer projeto sem configuração |

#### Plano de execução (ordem recomendada)

> Executar depois das Fases 4 e 5 para não retrabalhar código que ainda será corrigido.

| # | Passo | Notas |
|---|---|---|
| 6.1 | Criar `types.ts` e `constants.ts`; atualizar imports no monólito | Zero comportamento alterado — só movimentação |
| 6.2 | Criar `lib/worldAtlas.ts` (singleton) + `lib/geo.ts` (helpers puros) | Resolve 4.4 e centraliza funções sem React |
| 6.3 | Criar `lib/draw/drawHelpers.ts` eliminando a duplicação da lógica de truncagem | Resolve a duplicação identificada na avaliação |
| 6.4 | Criar `lib/draw/drawDefault.ts` e `lib/draw/drawLiveAttack.ts`; extrair dos `if (mode === ...)` do `draw()` | `draw()` no componente vira orquestrador de chamadas |
| 6.5 | Criar `hooks/useGlobeInteraction.ts` | Extrai drag, versor, inércia |
| 6.6 | Criar `hooks/useGlobeRotation.ts` | Extrai waypoints, easing, autoRotate |
| 6.7 | Criar `hooks/useGlobeZoom.ts` e `hooks/useGlobeHover.ts` | Extrai wheel/keyboard e hit-test |
| 6.8 | Criar `ui/GlobeTooltip.tsx`, `ui/GlobeLegend.tsx`, `ui/GlobeSpinner.tsx` | Extrai JSX condicional do render |
| 6.9 | Reescrever `InteractiveGlobe.tsx` como orquestrador fino usando todos os hooks e sub-componentes | Resultado esperado: ~120 linhas, sem lógica inline |
| 6.10 | Criar `index.ts` expondo a API pública | `export { InteractiveGlobe, DEFAULT_WAYPOINTS } from "./InteractiveGlobe"` + re-export de tipos |

---

## 3. Sugestões Rejeitadas — Resumo

| Sugestão | Razão principal |
|---|---|
| `getLandShade` (luminosidade dinâmica da terra) | Nova dependência (`d3-color`), custo de CPU por frame, ganho visual marginal |
| Upgrade para atlas 50m | +165 KB no bundle sem ganho funcional na escala de exibição |
| `imageSmoothingEnabled` para antialiasing de arcos | Tecnicamente inaplicável — só afeta `drawImage()`, não paths |
| Clusterização de marcadores | Overkill para o tamanho atual dos dados (≤10 marcadores) |
| Formas geométricas para daltonismo | Complexidade de renderização alta, sem requisito explícito |

---

## 4. Ordem de Execução Recomendada

```
Fases 1–3 ✅ CONCLUÍDAS

Fase 4 (executar em bloco — independentes entre si, alto impacto imediato)
  → 4.1 Cache topojson  →  4.2 Cache geoInterpolate  →  4.3 Cache graticule  →  4.4 Singleton atlas

Fase 5 (bugs pontuais — podem ser executados em qualquer ordem)
  → 5.1 aria-label  →  5.2 .catch atlas  →  5.3 Tooltip clamp
  → 5.4 focus-visible  →  5.5 visibilitychange  →  5.6 arcPrevTRef Map

Fase 6 (modularização — executar após Fases 4 e 5 para não retrabalhar)
  → 6.1 types/constants  →  6.2 worldAtlas + geo  →  6.3 drawHelpers
  → 6.4 drawDefault + drawLiveAttack  →  6.5–6.7 hooks
  → 6.8 sub-componentes UI  →  6.9 InteractiveGlobe thin  →  6.10 index.ts
```

---

## 5. Notas Técnicas

- **Dependências externas do componente:** `d3-geo`, `d3-ease`, `topojson-client`, `versor`, `world-atlas`. Todas devem constar no `package.json` do projeto destino ao copiar o componente.
- **Breaking changes:** Nenhuma das melhorias das Fases 4–6 altera a API pública (`GlobeMarker`, `AttackOrigin`, `InteractiveGlobeProps`). A modularização é puramente interna.
- **Compatibilidade de framework:** Todos os hooks usam apenas APIs do React — `useRef`, `useEffect`, `useState`, `useCallback`. Sem dependência de Next.js, Vite ou outros frameworks.
- **Teste visual mínimo após Fase 4:** Validar no Chromium e Firefox. Confirmar que `landRef` e `bordersRef` são preenchidos antes do primeiro draw — o guard `if (world)` existente cobre o race condition.
- **Teste de portabilidade após Fase 6:** Copiar o diretório `interactive-globe/` para um projeto React + Vite limpo e verificar que compila sem ajustar imports internos.
