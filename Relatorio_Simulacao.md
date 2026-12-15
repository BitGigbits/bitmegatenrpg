# Simulação de equilíbrio: dano, custo, efeitos, acerto, HP e MP

**Como foi feita:** o próprio app criou 70 personagens (as 7 linhagens × os 5 arquétipos, duas vezes cada), com atributos iniciais típicos (8 valores 8–14, os maiores no bônus do arquétipo), e subiu cada um do nível 1 ao 30 com AUTOMÁTICO + CONFIRMAR da subida de nível (as mesmas regras e dados da ficha). Em cada nível foram guardados HP, MP, ESQ, DEF, deslocamento, atributos e afinidades. Depois cada habilidade foi calculada com esses números.

- **Quem lança:** o "especialista" da categoria: Feiticeiro (Mágica), Polímata (Física), Trapaceiro (Efeito), Guardião (Suporte/cura), no primeiro nível em que a tabela de limite permite. A afinidade usada é a maior afinidade elemental do personagem naquele nível.
- **Alvo:** o personagem médio do mesmo nível (média dos 70).
- **Valores:** dano médio dos dados; acerto com d50 (1 erra, 50 acerta e dá crítico ×1,5); empate contra a ESQ acerta.
- **Habilidades sem tier** foram tratadas como disponíveis no nível 1.

## Perfil dos personagens (média)

| Nível | 1 | 5 | 10 | 14 | 20 | 24 | 30 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| HP | 17 | 54 | 115 | 160 | 258 | 312 | 439 |
| MP | 21 | 68 | 150 | 213 | 350 | 428 | 609 |
| ESQ | 28 | 30 | 32 | 33 | 35 | 36 | 37 |
| DEF | 26 | 27 | 28 | 29 | 30 | 31 | 32 |
| Deslocamento (m) | 6,2 | 7,1 | 7,6 | 8,1 | 8,5 | 9,2 | 9,9 |
| Modificador do atributo principal | ~6 | ~9 | ~12 | ~14,5 | ~18,5 | 20,3 | 20,5 (teto) |

**Por arquétipo, no nível 30:**

| Arquétipo | HP | MP | ESQ | DEF | Deslocamento |
| --- | --- | --- | --- | --- | --- |
| Guardião | 818 | 698 | 30 | 44,5 | 8,8 m |
| Polímata | 478 | 302 | 45,5 | 34 | 14 m |
| Trapaceiro | 352 | 804 | 29 | 29,5 | 7,9 m |
| Batedor | 291 | 433 | 46,5 | 26 | 10,3 m |
| Feiticeiro | 256 | 810 | 35 | 26 | 8,3 m |

As linhagens quase não mudam esses números (±4% entre elas). A diferença real de resistência e de MP vem do arquétipo. Os demônios do compêndio têm por volta do dobro do HP de um jogador do mesmo nível (Yama, nível 6: 155 HP).

## O que a simulação mostra

1. **O nível 1 é letal demais.** A tabela da categoria principal libera o tier 2 já no nível 1. Agilao, Bufula, Zionga, Psio, Eiga, Kouga e Terazi (5d6 + 1,5×MAG) tiram em média **159% do HP** de um personagem de nível 1, e um T1 (Agi) tira 70%. O Feiticeiro tem 12 HP no nível 1: qualquer T1 crítico ou T2 o derruba.
2. **No fim do jogo o dano trava e o HP não.** O dano para de crescer quando o atributo chega a 50 (modificador 20,5) e a afinidade a +10, por volta do nível 20–24. O HP continua subindo ~15 por nível. No nível 30, T1 tira 8% e T2 13% do HP médio (8 a 12 golpes). Sem tiers 4–6 a luta do fim de jogo fica longa.
3. **O MP só pesa no começo.** Um T2 custa 70–93% do MP do Feiticeiro no nível 1, 7–9% no nível 10 e 1–2% no nível 20. Três coisas se somam: o MP cresce rápido, o custo é fixo e o desconto de afinidade chega a −75%. Do nível ~10 em diante o MP quase não limita.
4. **Efeitos de status ficam impossíveis de tirar.**
   - Aplicar está bom: Pulinpa/Paralama vão de ~46% no nível 1 a ~70% no nível 25–30.
   - Sair não está. A dificuldade soma dois atributos totais do lançador mais o nível, e cresce bem mais rápido que o d50 + resistência do alvo.
   - Do nível 8 em diante a Paralisia quase não sai (2% por rodada até a 3ª). Do nível 14 em diante ninguém sai de nada antes do limite de 3 rodadas, só com 50 natural.
5. **O acerto físico cai com o nível.** O Feiticeiro acerta cada vez mais: 56% no nível 1 e 68% no 30, porque a INT cresce mais que a ESQ.
   - O Polímata vai de 54% para 44%: a subida automática dá FOR, mas o acerto físico usa TEC.
   - Contra Batedores (ESQ 46) o Polímata acerta só 24–30%.
   - Contra a DEF de um Guardião, o Batedor fica em ~52% o jogo todo.
6. **Área rende mais que alvo único.**
   - Uma T2 em área (5d6 + MAG) causa 88% do dano da T2 de alvo único por ~30% a mais de custo e atinge vários alvos.
   - Mazionga e Mapsio (3d6) destoam das outras T2 em área (5d6). Magarula custa 18 MP; as outras, 26.
   - Hálito de Fogo (3d8 + MAG, 1 a 4 golpes, indefensável) é a habilidade de área mais forte do banco.
7. **Curas.** Dia (sem tier, 5d10 + MAG) cura ~196% do HP médio no nível 1. Di cura 68%.
8. **Deslocamento.** O Polímata chega a 14 m no nível 30; os outros, a 8–10 m. O alcance das magias é de 6 a 9 m.

## Propostas (nada disso foi aplicado: você decide)

| # | Problema | Opção | Efeito simulado |
| --- | --- | --- | --- |
| 1 | Nível 1 letal | a) Categoria principal libera T2 no nível 3 (tabela 1/3/4/8/14/18) | O T2 chega quando o HP médio já é ~34 (88%) |
| | | b) +15 de HP base na criação | O T1 cai de 70% para 37% do HP no nível 1 |
| | | **Recomendo a + b** | |
| 2 | Fim de jogo longo | a) Toda habilidade de dano soma **+ Nível/2** (o app já lê "Nv" nas fórmulas) | T1/T2 no nível 30: 12% / 17% (hoje 8% / 13%) |
| | | b) Metade do ganho de HP depois do nível 10 | T2 no nível 30: 21% |
| | | c) Tiers 4–6 no modelo abaixo | T4–T6 no nível 30: 16% / 21% / 24% |
| | | **Recomendo c** (você já vai criar as habilidades), **mais a se quiser que T1/T2 continuem úteis** | |
| 3 | MP sobra | a) Desconto máximo de afinidade de −45% (em vez de −75%) | |
| | | b) Tiers 4–6 mais caros (32 / 45 / 60 MP de base) | |
| | | c) Aceitar o MP como recurso do começo do jogo | |
| 4 | Ninguém sai de efeito | B) Dificuldade = **25 + mod. dos atributos do lançador + Nível/2** | Paralisia no nível 10: 32% / 44% / 56% por rodada; no nível 20: 6% / 18% / 30% |
| | | A) Só um atributo total + nível | Fácil demais no começo (80% no nível 1) |
| | | **Recomendo B** | |
| 5 | Acerto físico cai | Acerto físico com FOR ou TEC (o maior), ou orientar o Polímata a subir TEC | |
| 6 | Área | Padronizar T2 em área em 4d6 + ATR / 24 MP, ou subir Mazionga e Mapsio para 5d6 / 26 MP | |
| 7 | Dia forte no nível 1 | Dia vira tier 2 (como as outras 5d6+) | |

**Modelo para tiers 4–6 (alvo único).** A área usa os mesmos dados com o atributo ×1 e TdC −1:

| Tier | Fórmula | Nível 14 | Nível 20 | Nível 30 | Custo base |
| --- | --- | --- | --- | --- | --- |
| 4 | 7d8 + 1,5×ATR + Elemento | 61 (38%) | 69 (27%) | 72 (16%) | 32 |
| 5 | 9d8 + 2×ATR + Elemento | 77 (48%) | 88 (34%) | 92 (21%) | 45 |
| 6 | 12d8 + 2×ATR + Elemento | 91 (57%) | 101 (39%) | 105 (24%) | 60 |

**Tiers sugeridos para as habilidades sem tier** (pelo dano e pelo efeito; você decide):

| Tier | Habilidades |
| --- | --- |
| T1 | Ferrão Venenoso, Mordida Selvagem, Disparo Singular, Corte Crítico, Espada Veloz, Garras Venenosas, Fender, Di |
| T2 | Mordida Paralisante, Disparo Sagaz, Dança das Garras, Demon Sword, Medi, Dia |
| T3 | Estocada Infernal, Avanço de Agulhas, Retalho Ichimonji, Agirama, Hálito de Fogo, Veredito Sombrio |
| T4 | Último Recurso |

## Tabelas completas
### Dano por habilidade (especialista da categoria, alvo = personagem médio do mesmo nível)
Colunas: nível em que o especialista aprende · dano médio · % do HP do alvo médio · ataques para derrubar · chance de acertar a ESQ média · custo com a afinidade do nível · usos com o MP cheio. Depois os mesmos números no nível 20 e no 30.
| Skill | T | Cat. | Nv | Dano | %HP | Golpes | Acerto | Custo | Usos | Nv20 dano / %HP / usos | Nv30 dano / %HP / usos |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Estocada Infernal | — | F | 1 | 22.1 | 128% | 1 | 54% | 18 | 0 | 56 / 22% / 35 | 60 / 14% / 60 |
| Avanço de Agulhas | — | F | 1 | 18.6 | 108% | 1 | 54% | 14 | 1 | 31 / 12% / 44 | 35 / 8% / 75 |
| Mordida Paralisante | — | F | 1 | 17 | 99% | 2 | 54% | 10 | 1 | 39 / 15% / 59 | 41 / 9% / 100 |
| Ferrão Venenoso | — | F | 1 | 12 | 70% | 2 | 54% | 7 | 2 | 34 / 13% / 89 | 36 / 8% / 150 |
| Disparo Sagaz | — | F | 1 | 15.5 | 90% | 2 | 54% | 9 | 1 | 37 / 14% / 89 | 40 / 9% / 150 |
| Mordida Selvagem | — | F | 1 | 13.5 | 79% | 2 | 54% | 5 | 3 | 35 / 14% / 179 | 38 / 9% / 301 |
| Disparo Singular | — | F | 1 | 12 | 70% | 2 | 54% | 3 | 5 | 34 / 13% / 179 | 36 / 8% / 301 |
| Cortes Infernais | 3 | F | 4 | 14 | 32% | 4 | 52% | 15 | 2 | 32 / 12% / 35 | 34 / 8% / 60 |
| Guilhotina | 3 | F | 4 | 28 | 63% | 2 | 52% | 20 | 1 | 46 / 18% / 29 | 48 / 11% / 50 |
| Garras Atordoantes | 3 | F | 4 | 21 | 48% | 3 | 52% | 14 | 2 | 39 / 15% / 44 | 41 / 9% / 75 |
| Corte Crítico | — | F | 1 | 9 | 53% | 2 | 54% | 7 | 2 | 31 / 12% / 89 | 33 / 8% / 150 |
| Retalho Ichimonji | — | F·área | 1 | 18.8 | 109% | 1 | 54% | 16 | 1 | 47 / 18% / 44 | 50 / 11% / 75 |
| Dança das Garras | — | F | 1 | 4.5 | 26% | 4 | 54% | 12 | 1 | 15 / 6% / 59 | 15 / 3% / 100 |
| Corte Poderoso | 2 | F | 1 | 20.5 | 119% | 1 | 54% | 12 | 1 | 42 / 16% / 59 | 45 / 10% / 100 |
| Garras Furiosas | 2 | F | 1 | 17 | 99% | 2 | 54% | 10 | 1 | 39 / 15% / 59 | 41 / 9% / 100 |
| Espada Veloz | — | F | 1 | 10 | 58% | 2 | 54% | 9 | 1 | 32 / 12% / 89 | 34 / 8% / 150 |
| Garras Venenosas | — | F | 1 | 12 | 70% | 2 | 54% | 7 | 2 | 34 / 13% / 89 | 36 / 8% / 150 |
| Fender | — | F | 1 | 13 | 76% | 2 | 54% | 3 | 5 | 35 / 14% / 179 | 37 / 8% / 301 |
| Snipe | 3 | F | 4 | 19.5 | 44% | 3 | 100% | 10 | 3 | 37 / 14% / 59 | 40 / 9% / 100 |
| Quebra-Presas | 3 | F | 4 | 19.5 | 44% | 3 | 52% | 14 | 2 | 37 / 14% / 44 | 40 / 9% / 75 |
| Rebuliço | 3 | F·área | 4 | 14 | 32% | 4 | 58% | 18 | 1 | 32 / 12% / 35 | 34 / 8% / 60 |
| Avanço Raivoso | 2 | F·área | 1 | 11 | 64% | 2 | 54% | 8 | 2 | 33 / 13% / 89 | 35 / 8% / 150 |
| Avanço Mortal | 2 | F | 1 | 13 | 76% | 2 | 54% | 12 | 1 | 35 / 14% / 59 | 37 / 8% / 100 |
| Soco Sônico | 2 | F | 1 | 15.5 | 90% | 2 | 54% | 11 | 1 | 37 / 14% / 59 | 40 / 9% / 100 |
| Cabeçada | 2 | F | 1 | 18.8 | 109% | 1 | 58% | 11 | 1 | 47 / 18% / 59 | 50 / 11% / 100 |
| Ataque Aéreo | 1 | F·área | 1 | 10 | 58% | 2 | 54% | 5 | 3 | 32 / 12% / 179 | 34 / 8% / 301 |
| Investida | 1 | F | 1 | 13.5 | 79% | 2 | 58% | 6 | 2 | 35 / 14% / 89 | 38 / 9% / 150 |
| Pancada | 1 | F | 1 | 13 | 76% | 2 | 54% | 3 | 5 | 35 / 14% / 179 | 37 / 8% / 301 |
| Último Recurso | — | M | 1 | 27.7 | 161% | 1 | 56% | 1 | 28 | 43 / 17% / 463 | 46 / 10% / 809 |
| Megido | 3 | M·área | 4 | 37.5 | 85% | 2 | 56% | 24 | 2 | 56 / 22% / 66 | 58 / 13% / 115 |
| Hálito Pestilento | 3 | M·área | 4 | 19.5 | 44% | 3 | 56% | 14 | 5 | 38 / 15% / 115 | 40 / 9% / 202 |
| Drenar Energia | 3 | M | 4 | 17.5 | 40% | 3 | 56% | 6 | 11 | 36 / 14% / 231 | 38 / 9% / 404 |
| Fluido Corrosivo | 2 | M | 1 | 6.6 | 38% | 3 | 56% | 1 | 28 | 19 / 8% / 463 | 21 / 5% / 809 |
| Drenar Espírito | 1 | M | 1 | 9.1 | 53% | 2 | 56% | 4 | 7 | 31 / 12% / 463 | 33 / 8% / 809 |
| Drenar Vida | 1 | M | 1 | 10.1 | 59% | 2 | 56% | 6 | 4 | 32 / 12% / 231 | 34 / 8% / 404 |
| Veredito Sombrio | — | M | 1 | 7.5 | 44% | 3 | 56% | 32 | 0 | 8 / 3% / 57 | 8 / 2% / 101 |
| Demon Sword | — | M | 1 | 10 | 58% | 2 | 56% | 10 | 2 | 22 / 9% / 154 | 24 / 5% / 269 |
| Maeiga | 2 | M·área | 1 | 24.1 | 140% | 1 | 56% | 26 | 1 | 46 / 18% / 66 | 48 / 11% / 115 |
| Eiga | 2 | M | 1 | 27.4 | 159% | 1 | 56% | 20 | 1 | 55 / 21% / 92 | 58 / 13% / 161 |
| Maeiha | 1 | M·área | 1 | 12.1 | 70% | 2 | 56% | 8 | 3 | 34 / 13% / 231 | 36 / 8% / 404 |
| Eiha | 1 | M | 1 | 12.1 | 70% | 2 | 56% | 6 | 4 | 34 / 13% / 231 | 36 / 8% / 404 |
| Kouga | 2 | M | 1 | 27.4 | 159% | 1 | 56% | 16 | 1 | 55 / 21% / 115 | 58 / 13% / 202 |
| Kouha | 1 | M | 1 | 12.1 | 70% | 2 | 56% | 6 | 4 | 34 / 13% / 231 | 36 / 8% / 404 |
| Mapsio | 2 | M·área | 1 | 17.1 | 99% | 2 | 56% | 18 | 1 | 39 / 15% / 92 | 41 / 9% / 161 |
| Mapsi | 1 | M·área | 1 | 10.1 | 59% | 2 | 56% | 8 | 3 | 32 / 12% / 231 | 34 / 8% / 404 |
| Psio | 2 | M | 1 | 27.4 | 159% | 1 | 56% | 20 | 1 | 55 / 21% / 92 | 58 / 13% / 161 |
| Psi | 1 | M | 1 | 12.1 | 70% | 2 | 56% | 5 | 5 | 34 / 13% / 463 | 36 / 8% / 809 |
| Marreta de Trovão | 2 | M | 1 | 12 | 70% | 2 | 42% | 16 | 1 | 34 / 13% / 115 | 36 / 8% / 202 |
| Espada de Trovão | 1 | M | 1 | 5.5 | 32% | 4 | 56% | 7 | 4 | 28 / 11% / 231 | 29 / 7% / 404 |
| Mazionga | 2 | M·área | 1 | 17.1 | 99% | 2 | 56% | 24 | 1 | 39 / 15% / 77 | 41 / 9% / 134 |
| Mazio | 1 | M·área | 1 | 12.1 | 70% | 2 | 56% | 10 | 2 | 34 / 13% / 154 | 36 / 8% / 269 |
| Zionga | 2 | M | 1 | 27.4 | 159% | 1 | 56% | 20 | 1 | 55 / 21% / 92 | 58 / 13% / 161 |
| Zio | 1 | M | 1 | 12.1 | 70% | 2 | 56% | 6 | 4 | 34 / 13% / 231 | 36 / 8% / 404 |
| Cortes de Vendaval | 2 | M | 1 | 10.5 | 61% | 2 | 56% | 16 | 1 | 33 / 13% / 115 | 34 / 8% / 202 |
| Espada de Vento | 1 | M | 1 | 5.5 | 32% | 4 | 56% | 7 | 4 | 28 / 11% / 231 | 29 / 7% / 404 |
| Magarula | 2 | M·área | 1 | 24.1 | 140% | 1 | 56% | 18 | 1 | 46 / 18% / 92 | 48 / 11% / 161 |
| Garula | 2 | M | 1 | 24.1 | 140% | 1 | 56% | 18 | 1 | 46 / 18% / 92 | 48 / 11% / 161 |
| Magaru | 1 | M·área | 1 | 12.1 | 70% | 2 | 56% | 9 | 3 | 34 / 13% / 231 | 36 / 8% / 404 |
| Garu | 1 | M | 1 | 12.1 | 70% | 2 | 56% | 5 | 5 | 34 / 13% / 463 | 36 / 8% / 809 |
| Estaca de Pedra | 2 | M | 1 | 13.5 | 79% | 2 | 56% | 18 | 1 | 36 / 14% / 92 | 37 / 8% / 161 |
| Materazi | 2 | M·área | 1 | 24.1 | 140% | 1 | 56% | 26 | 1 | 46 / 18% / 66 | 48 / 11% / 115 |
| Terazi | 2 | M | 1 | 27.4 | 159% | 1 | 56% | 20 | 1 | 55 / 21% / 92 | 58 / 13% / 161 |
| Matera | 1 | M·área | 1 | 12.1 | 70% | 2 | 56% | 10 | 2 | 34 / 13% / 154 | 36 / 8% / 269 |
| Tera | 1 | M | 1 | 13.1 | 76% | 2 | 56% | 6 | 4 | 35 / 14% / 231 | 37 / 8% / 404 |
| Mabufula | 2 | M·área | 1 | 24.1 | 140% | 1 | 56% | 26 | 1 | 46 / 18% / 66 | 48 / 11% / 115 |
| Bufula | 2 | M | 1 | 27.4 | 159% | 1 | 56% | 20 | 1 | 55 / 21% / 92 | 58 / 13% / 161 |
| Mabufu | 1 | M·área | 1 | 12.1 | 70% | 2 | 56% | 10 | 2 | 34 / 13% / 154 | 36 / 8% / 269 |
| Bufu | 1 | M | 1 | 12.1 | 70% | 2 | 56% | 6 | 4 | 34 / 13% / 231 | 36 / 8% / 404 |
| Hálito de Fogo | — | M·área | 1 | 20.1 | 117% | 1 | 56% | 30 | 0 | 42 / 16% / 57 | 44 / 10% / 101 |
| Agirama | — | M | 1 | 20.1 | 117% | 1 | 56% | 16 | 1 | 42 / 16% / 115 | 44 / 10% / 202 |
| Maragion | 2 | M·área | 1 | 24.1 | 140% | 1 | 56% | 26 | 1 | 46 / 18% / 66 | 48 / 11% / 115 |
| Agilao | 2 | M | 1 | 27.4 | 159% | 1 | 56% | 20 | 1 | 55 / 21% / 92 | 58 / 13% / 161 |
| Maragi | 1 | M·área | 1 | 12.1 | 70% | 2 | 56% | 10 | 2 | 34 / 13% / 154 | 36 / 8% / 269 |
| Agi | 1 | M | 1 | 12.1 | 70% | 2 | 56% | 6 | 4 | 34 / 13% / 231 | 36 / 8% / 404 |

### Escada de tiers: dano médio do especialista em %HP do alvo médio
| Tier | Mágica alvo único | Mágica área | Física alvo único | Física área |
| --- | --- | --- | --- | --- |
| 1 | 62% no nv 1 → 13% no 20 (12) | 68% no nv 1 → 13% no 20 (7) | 77% no nv 1 → 14% no 20 (2) | 58% no nv 1 → 12% no 20 (1) |
| 2 | 125% no nv 1 → 18% no 20 (12) | 128% no nv 1 → 17% no 20 (7) | 99% no nv 1 → 16% no 20 (5) | 64% no nv 1 → 13% no 20 (1) |
| 3 | 40% no nv 4 → 14% no 20 (1) | 65% no nv 4 → 18% no 20 (2) | 46% no nv 4 → 15% no 20 (5) | 32% no nv 4 → 12% no 20 (1) |
| 4 | — | — | — | — |
| 5 | — | — | — | — |

### Curas (Guardião, que tem Suporte como principal)
| Skill | T | Nv | Cura | % do HP médio | Nv20 | Nv30 |
| --- | --- | --- | --- | --- | --- | --- |
| Di | — | 1 | 11.6 | 68% | 33 (13%) | 36 (8%) |
| Medi | — | 1 | 10.6 | 62% | 32 (13%) | 35 (8%) |
| Dia | — | 1 | 33.6 | 196% | 55 (21%) | 58 (13%) |

### Efeitos de status (Trapaceiro lançando, alvo médio do mesmo nível)
Aplicar: d100 + atributo do efeito (total) + afinidade do grupo − resistência do alvo (total) ≥ 101 − chance. Sair: d50 + resistência (total) contra atributos de "sair" do lançador (total) + nível, mínimo 25, −6 por rodada.
| Nível | Pulinpa 40% (SOR vs INT) | Paralama 40% (SOR vs VIT) | Sair da Confusão: rodada 1 / 2 / 3 | Sair da Paralisia: rodada 1 / 2 / 3 |
| --- | --- | --- | --- | --- |
| 1 | 46% | 47% | 48% / 60% / 72% (dif. 43) | 42% / 54% / 66% (dif. 44) |
| 3 | 47% | 49% | 40% / 52% / 64% (dif. 48) | 30% / 42% / 54% (dif. 51) |
| 5 | 49% | 51% | 32% / 44% / 56% (dif. 53) | 18% / 30% / 42% (dif. 58) |
| 8 | 53% | 54% | 20% / 32% / 44% (dif. 60) | 2% / 12% / 24% (dif. 68) |
| 10 | 55% | 56% | 12% / 24% / 36% (dif. 65) | 2% / 2% / 12% (dif. 76) |
| 14 | 59% | 60% | 2% / 6% / 18% (dif. 75) | 2% / 2% / 2% (dif. 89) |
| 20 | 65% | 66% | 2% / 2% / 2% (dif. 89) | 2% / 2% / 2% (dif. 111) |
| 25 | 68% | 70% | 2% / 2% / 2% (dif. 103) | 2% / 2% / 2% (dif. 124) |
| 30 | 67% | 70% | 2% / 2% / 2% (dif. 115) | 2% / 2% / 2% (dif. 130) |

### Custo x MP: porcentagem do MP máximo por uso (especialista, com a afinidade do nível)
| Skill | Nv de acesso | % do MP no acesso | % no nv 10 | % no nv 20 | % no nv 30 |
| --- | --- | --- | --- | --- | --- |
| Último Recurso | 1 | 4% | 1% | 0% | 0% |
| Megido | 4 | 34% | 10% | 2% | 1% |
| Hálito Pestilento | 4 | 20% | 6% | 1% | 0% |
| Drenar Energia | 4 | 8% | 3% | 0% | 0% |
| Fluido Corrosivo | 1 | 4% | 1% | 0% | 0% |
| Drenar Espírito | 1 | 14% | 2% | 0% | 0% |
| Drenar Vida | 1 | 21% | 2% | 0% | 0% |
| Veredito Sombrio | 1 | 114% | 11% | 2% | 1% |
| Demon Sword | 1 | 36% | 4% | 1% | 0% |
| Maeiga | 1 | 93% | 9% | 2% | 1% |
| Eiga | 1 | 71% | 7% | 1% | 1% |
| Maeiha | 1 | 28% | 3% | 0% | 0% |
| Eiha | 1 | 21% | 2% | 0% | 0% |
| Kouga | 1 | 57% | 6% | 1% | 0% |
| Kouha | 1 | 21% | 2% | 0% | 0% |
| Mapsio | 1 | 64% | 7% | 1% | 1% |
| Mapsi | 1 | 28% | 3% | 0% | 0% |
| Psio | 1 | 71% | 7% | 1% | 1% |
| Psi | 1 | 18% | 2% | 0% | 0% |
| Marreta de Trovão | 1 | 57% | 6% | 1% | 0% |
| Espada de Trovão | 1 | 25% | 3% | 0% | 0% |
| Mazionga | 1 | 85% | 9% | 1% | 1% |
| Mazio | 1 | 36% | 4% | 1% | 0% |
| Zionga | 1 | 71% | 7% | 1% | 1% |
| Zio | 1 | 21% | 2% | 0% | 0% |
| Cortes de Vendaval | 1 | 57% | 6% | 1% | 0% |
| Espada de Vento | 1 | 25% | 3% | 0% | 0% |
| Magarula | 1 | 64% | 7% | 1% | 1% |
| Garula | 1 | 64% | 7% | 1% | 1% |
| Magaru | 1 | 32% | 3% | 0% | 0% |
| Garu | 1 | 18% | 2% | 0% | 0% |
| Estaca de Pedra | 1 | 64% | 7% | 1% | 1% |
| Materazi | 1 | 93% | 9% | 2% | 1% |
| Terazi | 1 | 71% | 7% | 1% | 1% |
| Matera | 1 | 36% | 4% | 1% | 0% |
| Tera | 1 | 21% | 2% | 0% | 0% |
| Mabufula | 1 | 93% | 9% | 2% | 1% |
| Bufula | 1 | 71% | 7% | 1% | 1% |
| Mabufu | 1 | 36% | 4% | 1% | 0% |
| Bufu | 1 | 21% | 2% | 0% | 0% |

### Chance de acertar (d50 + modificador de acerto contra a ESQ do alvo)
| Nível | Feiticeiro (INT) x ESQ média | Feiticeiro x Batedor | Polímata (TEC) x ESQ média | Polímata x Batedor | Batedor (TEC) x Guardião (DEF) |
| --- | --- | --- | --- | --- | --- |
| 1 | 56% | 48% | 54% | 46% | 54% |
| 5 | 58% | 48% | 52% | 42% | 52% |
| 10 | 60% | 48% | 50% | 38% | 54% |
| 15 | 62% | 48% | 48% | 32% | 52% |
| 20 | 66% | 48% | 44% | 26% | 52% |
| 25 | 68% | 48% | 44% | 24% | 52% |
| 30 | 68% | 50% | 48% | 30% | 54% |

### Variantes: % do HP do alvo médio por golpe do especialista (Agi = T1, Agilao = T2)
| Nível | Atual: T1 | Atual: T2 | + Nível: T1 | + Nível: T2 | + Nível/2: T1 | + Nível/2: T2 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 70% | 159% | 76% | 165% | 70% | 159% |
| 3 | 42% | 88% | 51% | 97% | 45% | 91% |
| 5 | 31% | 62% | 40% | 71% | 35% | 66% |
| 10 | 20% | 36% | 29% | 45% | 24% | 40% |
| 15 | 16% | 28% | 25% | 37% | 20% | 32% |
| 20 | 13% | 21% | 21% | 29% | 17% | 25% |
| 25 | 11% | 18% | 19% | 26% | 15% | 22% |
| 30 | 8% | 13% | 15% | 20% | 12% | 17% |

### Variantes de HP: mesmo dano atual contra HP com crescimento por nível reduzido
| Nível | HP médio atual | T2 atual | HP com metade do ganho após o nv 10 | T2 nesse HP | HP base +15 na criação | T1 nesse HP (nv 1) |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 17 | 159% | 17 | 159% | 32 | 37% |
| 5 | 54 | 62% | 54 | 62% | 69 | 24% |
| 10 | 115 | 36% | 115 | 36% | 130 | 18% |
| 15 | 172 | 28% | 143 | 33% | 187 | 15% |
| 20 | 258 | 21% | 186 | 30% | 273 | 12% |
| 25 | 326 | 18% | 220 | 26% | 341 | 11% |
| 30 | 439 | 13% | 277 | 21% | 454 | 8% |

### Variantes para sair do efeito (Paralisia: Trapaceiro lança, alvo médio resiste com VIT total)
| Nível | Atual: SOR+MAG (total) + Nv | A: 1 atributo (total) + Nv | B: 25 + mod SOR + mod MAG + Nv/2 |
| --- | --- | --- | --- |
| 1 | 42% / 54% / 66% (dif. 44) | 80% / 80% / 80% (dif. 25) | 54% / 66% / 78% (dif. 38) |
| 5 | 18% / 30% / 42% (dif. 58) | 72% / 84% / 84% (dif. 31) | 44% / 56% / 68% (dif. 45) |
| 10 | 2% / 2% / 12% (dif. 76) | 54% / 66% / 78% (dif. 43) | 32% / 44% / 56% (dif. 54) |
| 15 | 2% / 2% / 2% (dif. 93) | 36% / 48% / 60% (dif. 54) | 20% / 32% / 44% (dif. 62) |
| 20 | 2% / 2% / 2% (dif. 111) | 16% / 28% / 40% (dif. 66) | 6% / 18% / 30% (dif. 71) |
| 25 | 2% / 2% / 2% (dif. 124) | 2% / 14% / 26% (dif. 75) | 2% / 8% / 20% (dif. 78) |
| 30 | 2% / 2% / 2% (dif. 130) | 2% / 8% / 20% (dif. 80) | 2% / 6% / 18% (dif. 81) |

### Modelo para tiers 4–6 (alvo único; área = mesmos dados com ATR ×1 e TdC −1)
| Tier | Fórmula sugerida | Nv 14 | Nv 20 | Nv 25 | Nv 30 | Custo base sugerido |
| --- | --- | --- | --- | --- | --- | --- |
| 4 | 7d8 + 1.5*MAG + Elemento | 61 (38%) | 69 (27%) | 72 (22%) | 72 (16%) | 32 |
| 5 | 9d8 + 2*MAG + Elemento | 77 (48%) | 88 (34%) | 92 (28%) | 92 (21%) | 45 |
| 6 | 12d8 + 2*MAG + Elemento | 91 (57%) | 101 (39%) | 105 (32%) | 105 (24%) | 60 |