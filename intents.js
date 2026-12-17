/**
 * Dados de Intents, Missões Visuais e Dicionário COCO-SSD em Português
 * Tutorial S4 (Passos 2 e 4) + Tutorial S5 (Refinamentos)
 */
window.OLHAR_AMIGO_DATA = {
  // 8 Intents estruturadas (acima do mínimo de 5 pedido no Tutorial S4)
  intents: [
    {
      id: "saudacao",
      keywords: ["ola", "olá", "oi", "bom dia", "boa tarde", "boa noite", "hey"],
      responses: {
        child:
          "Olá! Eu sou o Olhar Amigo. Estou aqui para te ajudar passo a passo. Queres organizar a mochila, arrumar a secretária ou ver o que está à frente da câmara?",
        adult:
          "Olá! Sou o Olhar Amigo, o teu assistente de organização e autonomia. Podes pedir ajuda para planear tarefas, verificar objetos pela câmara ou ativar o Modo IA."
      }
    },
    {
      id: "estado",
      keywords: ["como estas", "como estás", "tudo bem", "como te sentes"],
      responses: {
        child:
          "Estou calmo e pronto para te ajudar! E tu, como te sentes hoje? Se precisares de fazer uma pausa, diz-me.",
        adult:
          "Tudo tranquilo por aqui e pronto para ajudar na tua rotina. Como te estás a sentir neste momento?"
      }
    },
    {
      id: "higiene",
      keywords: ["rotina da manha", "rotina da manhã", "higiene", "dentes", "escova", "acordar"],
      responses: {
        child:
          "Rotina da manhã em 2 passos calmos:\n1. Pega na tua escova de dentes.\n2. Bebe um golo de água pelo copo.\nJá selecionei a missão 'Rotina da Manhã' na câmara para confirmares os 2 objetos!",
        adult:
          "Rotina rápida da manhã:\n1. Escova os dentes e bebe um copo de água.\n2. Confirma os itens essenciais antes de sair.\n3. Segue um passo de cada vez sem pressa."
      }
    },
    {
      id: "mala_trabalho",
      keywords: ["mala de trabalho", "faculdade", "aulas", "mala"],
      responses: {
        child:
          "Para preparar a mochila da escola:\n1. Pega na mochila.\n2. Coloca o livro ou caderno.\n3. Junta a garrafa de água.",
        adult:
          "Checklist para Trabalho / Faculdade:\n1. Pega na mochila ou mala.\n2. Confirma o portátil ou caderno.\n3. Confirma que levas o telemóvel.\nJá selecionei a missão 'Mala de Trabalho / Faculdade' na câmara!"
      }
    },
    {
      id: "mochila",
      keywords: ["mochila", "escola", "material", "preparar mochila", "caderno"],
      responses: {
        child:
          "Vamos preparar a mochila juntos em 3 passos simples:\n1. Pega na mochila.\n2. Coloca o livro ou caderno lá dentro.\n3. Junta a tua garrafa de água.\nDica: Usa a missão 'Preparar a Mochila' na câmara para confirmar cada objeto!",
        adult:
          "Checklist rápida antes de sair:\n1. Mochila ou mala principal.\n2. Portátil ou caderno necessários.\n3. Telemóvel e garrafa de água.\nPodes usar a câmara para confirmar visualmente os itens."
      }
    },
    {
      id: "secretaria",
      keywords: ["area de trabalho", "área de trabalho", "secretaria", "secretária", "mesa", "arrumar", "organizar"],
      responses: {
        child:
          "Para arrumar o teu espaço sem confusão:\n1. Junta os livros num só monte.\n2. Põe o copo ou garrafa num canto seguro.\n3. Deixa o espaço à frente livre.\nSe quiseres, usa 'Descrever Cena com IA' para eu confirmar contigo!",
        adult:
          "Organização da Área de Trabalho em 3 passos:\n1. Coloca o portátil ou teclado bem alinhado.\n2. Mantém o rato no espaço livre ao lado.\n3. Deixa a chávena ou garrafa num canto seguro.\nUsa a missão 'Organizar Área de Trabalho' na câmara para confirmar!"
      }
    },
    {
      id: "rotina_lanche",
      keywords: ["lanche", "sair de casa", "cozinha", "comer", "fome"],
      responses: {
        child:
          "Lanche & Sair de Casa em 3 passos:\n1. Prepara uma taça ou chávena.\n2. Junta uma fruta ou garrafa de água.\n3. Confirma o telemóvel se precisares.\nUsa a missão 'Lanche & Sair de Casa' na câmara para confirmar!",
        adult:
          "Rotina prática — Lanche & Sair de Casa:\n1. Prepara algo simples numa taça ou chávena.\n2. Junta uma peça de fruta ou garrafa de água.\n3. Antes de sair, confirma o telemóvel na missão visual."
      }
    },
    {
      id: "calma_pausa",
      keywords: ["calma", "nervoso", "nervosa", "ansioso", "ansiosa", "sobrecarregado", "barulho", "pausa", "ajuda", "dificil", "difícil"],
      responses: {
        child:
          "Está tudo bem. Vamos fazer uma pausa calma juntos:\n1. Inspira devagar pelo nariz (conta até 4).\n2. Segura o ar um bocadinho (conta até 4).\n3. Solta o ar devagar pela boca (conta até 4).\nFaz isso 3 vezes. Não há pressa.",
        adult:
          "Vamos reduzir o ritmo por um instante. Pausa sensorial 4-4-4:\n1. Inspira 4 segundos.\n2. Mantém 4 segundos.\n3. Expira 4 segundos.\nSe houver muito estímulo à volta, desativa o som aqui na página e foca apenas num passo de cada vez."
      }
    },
    {
      id: "visao_ajuda",
      keywords: ["camara", "câmara", "ver", "objeto", "foto", "imagem", "cena"],
      responses: {
        child:
          "Para eu ver o que está à tua frente, clica em 'Ativar Câmara' (ou em 'Carregar Imagem' para escolher uma foto). Depois podes clicar em 'Descrever Cena com IA'!",
        adult:
          "Podes usar o painel à esquerda para ativar a câmara (com consentimento local) ou carregar uma imagem do computador. O detetor identifica objetos acima de 50% de confiança e o botão 'Descrever Cena com IA' explica o contexto."
      }
    },
    {
      id: "cantinho_calma",
      keywords: ["cantinho", "peluche", "conforto", "brinquedo", "descansar"],
      responses: {
        child:
          "Vamos montar o teu momento de calma:\n1. Traz o teu peluche ou objeto favorito.\n2. Escolhe um livro calmo ou bebe um golo de água.\n3. Abre a 'Pausa Calma 4-4-4' ali em cima para respirar devagar!",
        adult:
          "Criar um espaço calmo ajuda a baixar o ritmo:\n1. Afasta distrações e barulho.\n2. Prepara água ou chá e usa a Pausa Calma 4-4-4 no topo."
      }
    },
    {
      id: "despedida",
      keywords: ["adeus", "tchau", "ate logo", "até logo", "obrigado", "obrigada", "consegui"],
      responses: {
        child:
          "Muito bem! Fico muito feliz por termos trabalhado juntos. Até à próxima missão!",
        adult:
          "Excelente trabalho. Sempre que precisares de organizar uma tarefa ou verificar algo, estarei aqui. Até breve!"
      }
    }
  ],

  // 6 Missões Visuais (3 para Criança + 3 para Jovem Adulto) alinhadas com COCO-SSD
  missions: [
    // --- Modo Criança (3 Missões) ---
    {
      id: "rotina_manha",
      profile: "child",
      title: "🦷 Rotina da Manhã",
      description: "Confirma os 2 itens simples da tua rotina da manhã.",
      items: [
        { id: "toothbrush", label: "Escova de Dentes", cocoClasses: ["toothbrush"] },
        { id: "cup", label: "Copo de Água", cocoClasses: ["cup", "wine glass"] }
      ]
    },
    {
      id: "mochila",
      profile: "child",
      title: "🎒 Preparar a Mochila",
      description: "Mostra à câmara ou carrega uma foto com os 3 itens escolares.",
      items: [
        { id: "backpack", label: "Mochila", cocoClasses: ["backpack"] },
        { id: "book", label: "Livro / Caderno", cocoClasses: ["book"] },
        { id: "bottle", label: "Garrafa de Água", cocoClasses: ["bottle"] }
      ]
    },
    {
      id: "lanche_sair_crianca",
      profile: "child",
      title: "🥣 Lanche & Sair de Casa",
      description: "Verifica os 3 itens simples para o lanche e saída.",
      items: [
        { id: "bowl", label: "Taça ou Chávena", cocoClasses: ["bowl", "cup", "wine glass"] },
        { id: "fruit", label: "Fruta ou Garrafa", cocoClasses: ["apple", "banana", "orange", "bottle"] },
        { id: "phone", label: "Telemóvel", cocoClasses: ["cell phone"] }
      ]
    },

    // --- Modo Jovem Adulto (3 Missões) ---
    {
      id: "area_trabalho",
      profile: "adult",
      title: "💻 Organizar Área de Trabalho",
      description: "Confirma que tens os itens essenciais organizados na secretária.",
      items: [
        { id: "laptop", label: "Portátil ou Teclado", cocoClasses: ["laptop", "keyboard"] },
        { id: "mouse", label: "Rato", cocoClasses: ["mouse"] },
        { id: "cup", label: "Chávena ou Garrafa", cocoClasses: ["cup", "wine glass", "bottle"] }
      ]
    },
    {
      id: "lanche_sair",
      profile: "adult",
      title: "🥣 Lanche & Sair de Casa",
      description: "Verifica os itens para o lanche rápido e saída com autonomia.",
      items: [
        { id: "bowl", label: "Taça ou Chávena", cocoClasses: ["bowl", "cup", "wine glass"] },
        { id: "fruit", label: "Fruta ou Garrafa", cocoClasses: ["apple", "banana", "orange", "bottle"] },
        { id: "phone", label: "Telemóvel", cocoClasses: ["cell phone"] }
      ]
    },
    {
      id: "mala_trabalho",
      profile: "adult",
      title: "🎒 Mala de Trabalho / Faculdade",
      description: "Confirma os itens antes de saíres para o trabalho ou aulas.",
      items: [
        { id: "bag", label: "Mochila ou Mala", cocoClasses: ["backpack", "handbag", "suitcase"] },
        { id: "work_item", label: "Portátil ou Caderno", cocoClasses: ["laptop", "book"] },
        { id: "phone", label: "Telemóvel", cocoClasses: ["cell phone"] }
      ]
    }
  ],

  // Tradução PT-PT completa das 80 classes COCO-SSD + categorias de cor (Tutorial S5)
  cocoTranslations: {
    person: { label: "Pessoa", category: "pessoa" },
    bicycle: { label: "Bicicleta", category: "espaco" },
    car: { label: "Carro", category: "espaco" },
    motorcycle: { label: "Mota", category: "espaco" },
    airplane: { label: "Avião", category: "espaco" },
    bus: { label: "Autocarro", category: "espaco" },
    train: { label: "Comboio", category: "espaco" },
    truck: { label: "Camião", category: "espaco" },
    boat: { label: "Barco", category: "espaco" },
    "traffic light": { label: "Semáforo", category: "espaco" },
    "fire hydrant": { label: "Boca de incêndio", category: "espaco" },
    "stop sign": { label: "Sinal de Stop", category: "espaco" },
    "parking meter": { label: "Parquímetro", category: "espaco" },
    bench: { label: "Banco", category: "espaco" },
    bird: { label: "Pássaro", category: "outro" },
    cat: { label: "Gato", category: "outro" },
    dog: { label: "Cão", category: "outro" },
    horse: { label: "Cavalo", category: "outro" },
    sheep: { label: "Ovelha", category: "outro" },
    cow: { label: "Vaca", category: "outro" },
    elephant: { label: "Elefante", category: "outro" },
    bear: { label: "Urso", category: "outro" },
    zebra: { label: "Zebra", category: "outro" },
    giraffe: { label: "Girafa", category: "outro" },
    backpack: { label: "Mochila", category: "escola" },
    umbrella: { label: "Guarda-chuva", category: "escola" },
    handbag: { label: "Mala", category: "escola" },
    tie: { label: "Gravata", category: "escola" },
    suitcase: { label: "Mala de viagem", category: "escola" },
    frisbee: { label: "Frisbee", category: "outro" },
    skis: { label: "Esquis", category: "outro" },
    snowboard: { label: "Snowboard", category: "outro" },
    "sports ball": { label: "Bola", category: "outro" },
    kite: { label: "Papagaio", category: "outro" },
    "baseball bat": { label: "Taco", category: "outro" },
    "baseball glove": { label: "Luva", category: "outro" },
    skateboard: { label: "Skate", category: "outro" },
    surfboard: { label: "Prancha", category: "outro" },
    "tennis racket": { label: "Raquete", category: "outro" },
    bottle: { label: "Garrafa", category: "alimentacao" },
    "wine glass": { label: "Copo", category: "alimentacao" },
    cup: { label: "Chávena / Copo", category: "alimentacao" },
    fork: { label: "Garfo", category: "alimentacao" },
    knife: { label: "Faca", category: "alimentacao" },
    spoon: { label: "Colher", category: "alimentacao" },
    bowl: { label: "Taça", category: "alimentacao" },
    banana: { label: "Banana", category: "alimentacao" },
    apple: { label: "Maçã", category: "alimentacao" },
    sandwich: { label: "Sandes", category: "alimentacao" },
    orange: { label: "Laranja", category: "alimentacao" },
    broccoli: { label: "Brócolos", category: "alimentacao" },
    carrot: { label: "Cenoura", category: "alimentacao" },
    "hot dog": { label: "Cachorro", category: "alimentacao" },
    pizza: { label: "Pizza", category: "alimentacao" },
    donut: { label: "Donut", category: "alimentacao" },
    cake: { label: "Bolo", category: "alimentacao" },
    chair: { label: "Cadeira", category: "espaco" },
    couch: { label: "Sofá", category: "espaco" },
    "potted plant": { label: "Planta / Vaso", category: "espaco" },
    bed: { label: "Cama", category: "espaco" },
    "dining table": { label: "Mesa", category: "espaco" },
    toilet: { label: "Sanita", category: "higiene" },
    tv: { label: "Ecrã / TV", category: "tecnologia" },
    laptop: { label: "Portátil", category: "tecnologia" },
    mouse: { label: "Rato", category: "tecnologia" },
    remote: { label: "Comando", category: "tecnologia" },
    keyboard: { label: "Teclado", category: "tecnologia" },
    "cell phone": { label: "Telemóvel", category: "tecnologia" },
    microwave: { label: "Micro-ondas", category: "alimentacao" },
    oven: { label: "Forno", category: "alimentacao" },
    toaster: { label: "Torradeira", category: "alimentacao" },
    sink: { label: "Lavatório / Lava-loiça", category: "higiene" },
    refrigerator: { label: "Frigorífico", category: "alimentacao" },
    book: { label: "Livro", category: "escola" },
    clock: { label: "Relógio", category: "espaco" },
    vase: { label: "Jarra", category: "espaco" },
    scissors: { label: "Tesoura", category: "escola" },
    "teddy bear": { label: "Peluche", category: "espaco" },
    "hair drier": { label: "Secador", category: "higiene" },
    toothbrush: { label: "Escova de dentes", category: "higiene" }
  },

  categoryColors: {
    escola: "#2D6A6A",       // Verde-petróleo calmo
    alimentacao: "#B4690E",  // Âmbar suave
    tecnologia: "#3B5B8C",   // Azul ardósia
    pessoa: "#6B4E71",       // Ameixa suave
    espaco: "#4E6E58",       // Verde salva
    higiene: "#2A7B88",      // Azul-marinho suave
    outro: "#5A6570"         // Cinzento neutro
  }
};
