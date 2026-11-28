# Lista de imagens dos produtos

Padrão escolhido: **PNG sem fundo (transparente) e sem sombra**. O site desenha a sombra e o brilho. Use imagem quadrada 1000×1000, produto de frente e centralizado, com o mesmo ângulo e a mesma luz em todas. Salve com o nome de arquivo indicado.

Para publicar um lote: se as imagens vierem com fundo, rode antes `python scripts/remover-fundo.py <entrada> <saida>` (IA, funciona até com vidro transparente). Depois rode `npm run imagens -- <pasta-com-os-png>`. O script recorta, centraliza, converte para WebP e salva em `public/produtos/`. Depois, aponte `img` no `supabase/catalogo-demo.json` e rode `npm run seed:gerar`.

## Cervejas (27)

| # | Produto | Arquivo | Imagem |
|---|---|---|---|
| 1 | Heineken Long Neck 330ml | `heineken-long-neck-330ml.png` | — |
| 2 | Heineken Lata 350ml — Pack 12 | `heineken-lata-350ml-pack-12.png` | — |
| 3 | Brahma Duplo Malte Lata 269ml | `brahma-duplo-malte-lata-269ml.png` | — |
| 4 | Skol Pilsen Lata 269ml | `skol-pilsen-lata-269ml.png` | — |
| 5 | Original 600ml (retornável) | `original-600ml-retornavel.png` | — |
| 6 | Stella Artois Lata 350ml | `stella-artois-lata-350ml.png` | ✅ |
| 7 | Corona Extra Long Neck 330ml | `corona-extra-long-neck-330ml.png` | ✅ |
| 8 | Spaten Lata 350ml | `spaten-lata-350ml.png` | ✅ |
| 9 | Budweiser Long Neck 330ml | `budweiser-long-neck-330ml.png` | ✅ |
| 10 | Amstel Lata 350ml | `amstel-lata-350ml.png` | ✅ |
| 11 | Brahma Chopp Lata 350ml | `brahma-chopp-lata-350ml.png` | ✅ |
| 12 | Itaipava Lata 350ml | `itaipava-lata-350ml.png` | ✅ |
| 13 | Eisenbahn Unfiltered Lata 350ml | `eisenbahn-unfiltered-lata-350ml.png` | ✅ |
| 14 | Michelob Ultra Long Neck 330ml | `michelob-ultra-long-neck-330ml.png` | ✅ |
| 15 | Heineken Lata 473ml | `heineken-lata-473ml.png` | ✅ |
| 16 | Heineken Garrafa 600ml | `heineken-garrafa-600ml.png` | ✅ |
| 17 | Heineken Zero Long Neck 330ml | `heineken-zero-long-neck-330ml.png` | ✅ |
| 18 | Petra Puro Malte Lata 350ml | `petra-puro-malte-lata-350ml.png` | ✅ |
| 19 | Devassa Puro Malte Lata 350ml | `devassa-puro-malte-lata-350ml.png` | ✅ |
| 20 | Bohemia Puro Malte Lata 350ml | `bohemia-puro-malte-lata-350ml.png` | ✅ |
| 21 | Colorado Appia Long Neck 355ml | `colorado-appia-long-neck-355ml.png` | — |
| 22 | Colorado Ribeirão Lager Long Neck 355ml | `colorado-ribeirao-lager-long-neck-355ml.png` | — |
| 23 | Baden Baden Golden Ale 600ml | `baden-baden-golden-ale-600ml.png` | — |
| 24 | Patagonia Amber Lager Long Neck 355ml | `patagonia-amber-lager-long-neck-355ml.png` | — |
| 25 | Beck's Long Neck 330ml | `becks-long-neck-330ml.png` | ✅ |
| 26 | Império Puro Malte Lata 350ml | `imperio-puro-malte-lata-350ml.png` | ✅ |
| 27 | Skol Litrão 1L (retornável) | `skol-litrao-1l-retornavel.png` | ✅ |

## Destilados (26)

| # | Produto | Arquivo | Imagem |
|---|---|---|---|
| 1 | Vodka Smirnoff 998ml | `vodka-smirnoff-998ml.png` | ✅ |
| 2 | Vodka Absolut 1L | `vodka-absolut-1l.png` | ✅ |
| 3 | Whisky Johnnie Walker Red Label 1L | `whisky-johnnie-walker-red-label-1l.png` | ✅ |
| 4 | Whisky Buchanan's Deluxe 12 anos 1L | `whisky-buchanans-deluxe-12-anos-1l.png` | ✅ |
| 5 | Gin Tanqueray London Dry 750ml | `gin-tanqueray-london-dry-750ml.png` | ✅ |
| 6 | Cachaça 51 965ml | `cachaca-51-965ml.png` | ✅ |
| 7 | Cachaça Leblon 750ml | `cachaca-leblon-750ml.png` | ✅ |
| 8 | Jägermeister 700ml | `jagermeister-700ml.png` | ✅ |
| 9 | Vodka Grey Goose 1L | `vodka-grey-goose-1l.png` | ✅ |
| 10 | Gin Gordon's London Dry 750ml | `gin-gordons-london-dry-750ml.png` | ✅ |
| 11 | Whisky Ballantine's Finest 1L | `whisky-ballantines-finest-1l.png` | ✅ |
| 12 | Whisky Chivas Regal 12 anos 1L | `whisky-chivas-regal-12-anos-1l.png` | ✅ |
| 13 | Tequila José Cuervo Especial 750ml | `tequila-jose-cuervo-especial-750ml.png` | ✅ |
| 14 | Rum Bacardí Carta Blanca 980ml | `rum-bacardi-carta-blanca-980ml.png` | ✅ |
| 15 | Cachaça Velho Barreiro 700ml | `cachaca-velho-barreiro-700ml.png` | ✅ |
| 16 | Campari 998ml | `campari-998ml.png` | ✅ |
| 17 | Vodka Ketel One 1L | `vodka-ketel-one-1l.png` | ✅ |
| 18 | Vodka Absolut Citron 1L | `vodka-absolut-citron-1l.png` | ✅ |
| 19 | Whisky Johnnie Walker Black Label 1L | `whisky-johnnie-walker-black-label-1l.png` | ✅ |
| 20 | Whiskey Jack Daniel's Tennessee Honey 1L | `whiskey-jack-daniels-tennessee-honey-1l.png` | ✅ |
| 21 | Whisky White Horse 1L | `whisky-white-horse-1l.png` | ✅ |
| 22 | Whisky Old Parr 12 anos 1L | `whisky-old-parr-12-anos-1l.png` | ✅ |
| 23 | Gin Beefeater London Dry 750ml | `gin-beefeater-london-dry-750ml.png` | ✅ |
| 24 | Gin Bombay Sapphire 750ml | `gin-bombay-sapphire-750ml.png` | ✅ |
| 25 | Licor 43 700ml | `licor-43-700ml.png` | ✅ |
| 26 | Licor Baileys 750ml | `licor-baileys-750ml.png` | ✅ |

## Vinhos e espumantes (18)

| # | Produto | Arquivo | Imagem |
|---|---|---|---|
| 1 | Casillero del Diablo Reserva Merlot 750ml | `casillero-del-diablo-reserva-merlot-750ml.png` | ✅ |
| 2 | Pérgola Tinto Suave 1L | `pergola-tinto-suave-1l.png` | ✅ |
| 3 | Chandon Brut 750ml | `chandon-brut-750ml.png` | ✅ |
| 4 | Santa Emiliana Reserva Cabernet Sauvignon 750ml | `santa-emiliana-reserva-cabernet-sauvignon-750ml.png` | ✅ |
| 5 | Viña Dalbosco Reserva Merlot 750ml | `vina-dalbosco-reserva-merlot-750ml.png` | ✅ |
| 6 | Los Vascos Cromas Gran Reserva Cabernet Sauvignon 750ml | `los-vascos-cromas-gran-reserva-cabernet-sauvignon-750ml.png` | ✅ |
| 7 | Toro de Piedra Gran Reserva Syrah Cabernet 750ml | `toro-de-piedra-gran-reserva-syrah-cabernet-750ml.png` | ✅ |
| 8 | Espumante Francisco de Aguirre VFA Brut 750ml | `espumante-francisco-de-aguirre-vfa-brut-750ml.png` | ✅ |
| 9 | Santa Helena Reservado Cabernet Sauvignon 750ml | `santa-helena-reservado-cabernet-sauvignon-750ml.png` | ✅ |
| 10 | Concha y Toro Reservado Cabernet Sauvignon 750ml | `concha-y-toro-reservado-cabernet-sauvignon-750ml.png` | ✅ |
| 11 | Miolo Seleção Cabernet Sauvignon & Merlot 750ml | `miolo-selecao-cabernet-sauvignon-merlot-750ml.png` | ✅ |
| 12 | Periquita Tinto 750ml | `periquita-tinto-750ml.png` | ✅ |
| 13 | Espumante Salton Brut 750ml | `espumante-salton-brut-750ml.png` | ✅ |
| 14 | Chandon Brut Rosé 750ml | `chandon-brut-rose-750ml.png` | ✅ |
| 15 | Casal Garcia Vinho Verde 750ml | `casal-garcia-vinho-verde-750ml.png` | ✅ |
| 16 | Trapiche Malbec 750ml | `trapiche-malbec-750ml.png` | ✅ |
| 17 | Alamos Malbec 750ml | `alamos-malbec-750ml.png` | ✅ |
| 18 | Quinta do Morgado Tinto Suave 750ml | `quinta-do-morgado-tinto-suave-750ml.png` | — |

## Drinks prontos (12)

| # | Produto | Arquivo | Imagem |
|---|---|---|---|
| 1 | Smirnoff Ice Long Neck 275ml | `smirnoff-ice-long-neck-275ml.png` | — |
| 2 | Beats Senses Lata 269ml | `beats-senses-lata-269ml.png` | — |
| 3 | Skol Beats Caipi Lata 269ml | `skol-beats-caipi-lata-269ml.png` | — |
| 4 | 51 Ice Balada 275ml | `51-ice-balada-275ml.png` | — |
| 5 | Absolut Vodka & Sprite Lata 269ml | `absolut-vodka-sprite-lata-269ml.png` | — |
| 6 | Xeque Mate 355ml | `xeque-mate-355ml.png` | — |
| 7 | Skol Beats GT Lata 269ml | `skol-beats-gt-lata-269ml.png` | — |
| 8 | Beats Red Mix Lata 269ml | `beats-red-mix-lata-269ml.png` | — |
| 9 | Smirnoff Ice Lata 269ml | `smirnoff-ice-lata-269ml.png` | — |
| 10 | Gordon's Gin & Tônica Lata 269ml | `gordons-gin-tonica-lata-269ml.png` | — |
| 11 | Jack Daniel's & Coca-Cola Lata 350ml | `jack-daniels-coca-cola-lata-350ml.png` | — |
| 12 | Catuaba Selvagem 1L | `catuaba-selvagem-1l.png` | — |

## Energéticos (12)

| # | Produto | Arquivo | Imagem |
|---|---|---|---|
| 1 | Red Bull 250ml | `red-bull-250ml.png` | — |
| 2 | Monster Energy 473ml | `monster-energy-473ml.png` | — |
| 3 | Monster Energy Ultra Lata 473ml | `monster-energy-ultra-lata-473ml.png` | — |
| 4 | Red Bull Tropical 250ml | `red-bull-tropical-250ml.png` | — |
| 5 | Red Bull Sugarfree 250ml | `red-bull-sugarfree-250ml.png` | — |
| 6 | Monster Ultra Fiesta Mango 473ml | `monster-ultra-fiesta-mango-473ml.png` | — |
| 7 | TNT Energy Drink Lata 473ml | `tnt-energy-drink-lata-473ml.png` | — |
| 8 | Red Bull Melancia 250ml | `red-bull-melancia-250ml.png` | — |
| 9 | Monster Pipeline Punch 473ml | `monster-pipeline-punch-473ml.png` | — |
| 10 | Burn Energy Drink Lata 260ml | `burn-energy-drink-lata-260ml.png` | — |
| 11 | Fusion Energy Drink 1L | `fusion-energy-drink-1l.png` | — |
| 12 | Baly Energy Drink 2L | `baly-energy-drink-2l.png` | — |

## Refrigerantes (18)

| # | Produto | Arquivo | Imagem |
|---|---|---|---|
| 1 | Coca-Cola 2,5L | `coca-cola-2-5l.png` | — |
| 2 | Guaraná Antarctica Lata 269ml | `guarana-antarctica-lata-269ml.png` | — |
| 3 | Água Tônica Antarctica Lata 350ml | `agua-tonica-antarctica-lata-350ml.png` | — |
| 4 | Coca-Cola Lata 310ml | `coca-cola-lata-310ml.png` | — |
| 5 | Sprite Lata 350ml | `sprite-lata-350ml.png` | — |
| 6 | Coca-Cola Sem Açúcar 2,5L | `coca-cola-sem-acucar-2-5l.png` | — |
| 7 | Fanta Laranja Lata 350ml | `fanta-laranja-lata-350ml.png` | — |
| 8 | Pepsi 2L | `pepsi-2l.png` | — |
| 9 | Guaraná Antarctica Lata 350ml | `guarana-antarctica-lata-350ml.png` | — |
| 10 | Schweppes Citrus Lata 350ml | `schweppes-citrus-lata-350ml.png` | — |
| 11 | H2OH! Limoneto 500ml | `h2oh-limoneto-500ml.png` | — |
| 12 | Guaraná Antarctica 2L | `guarana-antarctica-2l.png` | — |
| 13 | Coca-Cola 600ml | `coca-cola-600ml.png` | — |
| 14 | Sprite 2L | `sprite-2l.png` | — |
| 15 | Fanta Uva Lata 350ml | `fanta-uva-lata-350ml.png` | — |
| 16 | Kuat Guaraná 2L | `kuat-guarana-2l.png` | — |
| 17 | Schweppes Água Tônica Lata 350ml | `schweppes-agua-tonica-lata-350ml.png` | — |
| 18 | Pepsi Black Lata 350ml | `pepsi-black-lata-350ml.png` | — |

## Gelo, carvão, água e outros (15)

| # | Produto | Arquivo | Imagem |
|---|---|---|---|
| 1 | Água Mineral Minalba 510ml | `agua-mineral-minalba-510ml.png` | — |
| 2 | Gelo em Cubos 5kg | `gelo-em-cubos-5kg.png` | — |
| 3 | Carvão Vegetal 3kg | `carvao-vegetal-3kg.png` | — |
| 4 | Copo Descartável 300ml — 50 un | `copo-descartavel-300ml-50-un.png` | — |
| 5 | Água Mineral Minalba com Gás 300ml | `agua-mineral-minalba-com-gas-300ml.png` | — |
| 6 | Gelo em Cubos 10kg | `gelo-em-cubos-10kg.png` | — |
| 7 | Água Mineral Crystal 1,5L | `agua-mineral-crystal-1-5l.png` | — |
| 8 | Água de Coco Sococo 1L | `agua-de-coco-sococo-1l.png` | — |
| 9 | Gatorade Tangerina 500ml | `gatorade-tangerina-500ml.png` | — |
| 10 | Água Mineral Crystal 500ml | `agua-mineral-crystal-500ml.png` | — |
| 11 | Água com Gás Crystal 500ml | `agua-com-gas-crystal-500ml.png` | — |
| 12 | Água de Coco Kero Coco 1L | `agua-de-coco-kero-coco-1l.png` | — |
| 13 | Gelo Triturado 2kg | `gelo-triturado-2kg.png` | — |
| 14 | Carvão Vegetal 5kg | `carvao-vegetal-5kg.png` | — |
| 15 | Guardanapo de Papel 50 un | `guardanapo-de-papel-50-un.png` | — |

## Snacks e chocolates (22)

| # | Produto | Arquivo | Imagem |
|---|---|---|---|
| 1 | Doritos Queijo Nacho 120g | `doritos-queijo-nacho-120g.png` | — |
| 2 | Ruffles Original 115g | `ruffles-original-115g.png` | — |
| 3 | Pringles Original 104g | `pringles-original-104g.png` | — |
| 4 | Amendoim Crocante Dori Pettiz Cebola e Salsa 120g | `amendoim-crocante-dori-pettiz-cebola-e-salsa-120g.png` | — |
| 5 | Chocolate Lacta Laka 80g | `chocolate-lacta-laka-80g.png` | — |
| 6 | KitKat Dark 41,5g | `kitkat-dark-41-5g.png` | — |
| 7 | Bis Ao Leite 140g | `bis-ao-leite-140g.png` | — |
| 8 | Halls Mentol 28g | `halls-mentol-28g.png` | — |
| 9 | Cheetos 160g | `cheetos-160g.png` | — |
| 10 | Fandangos Presunto 140g | `fandangos-presunto-140g.png` | — |
| 11 | Cebolitos 91g | `cebolitos-91g.png` | — |
| 12 | Trident Menta 25,2g | `trident-menta-25-2g.png` | — |
| 13 | Sonho de Valsa 20g | `sonho-de-valsa-20g.png` | — |
| 14 | Ouro Branco 20g | `ouro-branco-20g.png` | — |
| 15 | Torcida Pimenta Mexicana 70g | `torcida-pimenta-mexicana-70g.png` | — |
| 16 | Ruffles Cebola e Salsa 115g | `ruffles-cebola-e-salsa-115g.png` | — |
| 17 | Pringles Creme e Cebola 104g | `pringles-creme-e-cebola-104g.png` | — |
| 18 | Chocolate Lacta Ao Leite 80g | `chocolate-lacta-ao-leite-80g.png` | — |
| 19 | Bis Xtra Ao Leite 45g | `bis-xtra-ao-leite-45g.png` | — |
| 20 | Snickers 45g | `snickers-45g.png` | — |
| 21 | Mentos Menta 37,5g | `mentos-menta-37-5g.png` | — |
| 22 | Halls Extra Forte 28g | `halls-extra-forte-28g.png` | — |

