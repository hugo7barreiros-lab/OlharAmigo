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
      id: "mochila",
      keywords: ["mochila", "escola", "material", "preparar mochila", "caderno"],
      responses: {
        child:
          "Vamos preparar a mochila juntos em 3 passos simples:\n1. Pega na mochila.\n2. Coloca o livro ou caderno lá dentro.\n3. Junta a tua garrafa de água.\nDica: Podes selecionar a missão 'Preparar a Mochila' na câmara para confirmar cada objeto!",
        adult:
          "Checklist rápida antes de sair:\n1. Mochila ou pasta principal.\n2. Documentos/livros ou portátil necessários.\n3. Garrafa de água e telemóvel.\nPodes usar a câmara para confirmar visualmente os itens."
      }
    },
    {
      id: "secretaria",
      keywords: ["secretaria", "secretária", "mesa", "arrumar", "organizar quarto"],
      responses: {
        child:
          "Para arrumar a secretária sem confusão:\n1. Junta os livros num só monte.\n2. Põe a garrafa ou chávena num canto seguro.\n3. Deixa o espaço à frente livre.\nSeleciona a missão 'Arrumar a Secretária' para eu verificar contigo!",
        adult:
          "Organização da área de trabalho em 3 passos:\n1. Retira loiça (chávenas/garrafas) da zona do teclado.\n2. Empilha livros e cadernos de um lado.\n3. Deixa apenas o essencial visível para manter o foco."
      }
    },
    {
      id: "rotina_lanche",
      keywords: ["lanche", "cozinha", "comer", "fome", "sair de casa", "rotina", "manha", "manhã"],
      responses: {
        child:
          "Hora do lanche ou rotina simples:\n1. Lava as mãos com água e sabão.\n2. Prepara uma fruta ou um copo de água.\n3. Arruma tudo no fim.\nSe quiseres, aponta a câmara para a mesa e clica em 'Descrever Cena com IA'.",
        adult:
          "Rotina prática — Lanche e Saída:\n1. Prepara algo simples numa taça ou chávena e junta uma peça de fruta ou água.\n2. Confirma que levas o telemóvel.\n3. Antes de sair, confirma chaves, telemóvel e mochila na missão visual."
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

  // 3 Missões Visuais alinhadas com classes reais do modelo COCO-SSD
  missions: [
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
      id: "secretaria",
      profile: "child",
      title: "📚 Arrumar a Secretária",
      description: "Confirma que os objetos principais estão organizados na mesa.",
      items: [
        { id: "laptop", label: "Portátil ou Teclado", cocoClasses: ["laptop", "keyboard"] },
        { id: "book", label: "Livro", cocoClasses: ["book"] },
        { id: "cup", label: "Chávena ou Garrafa", cocoClasses: ["cup", "bottle"] }
      ]
    },
    {
      id: "lanche_sair",
      profile: "adult",
      title: "🥣 Lanche & Sair de Casa",
      description: "Verifica os itens para o lanche rápido e saída com autonomia.",
      items: [
        { id: "bowl", label: "Taça ou Chávena", cocoClasses: ["bowl", "cup"] },
        { id: "fruit", label: "Fruta ou Garrafa", cocoClasses: ["apple", "banana", "orange", "bottle"] },
        { id: "phone", label: "Telemóvel", cocoClasses: ["cell phone"] }
      ]
    }
  ],

  // Tradução PT-PT + categorias de cor para caixas de deteção (Tutorial S5 - Refinamento)
  cocoTranslations: {
    person: { label: "Pessoa", category: "pessoa" },
    backpack: { label: "Mochila", category: "escola" },
    book: { label: "Livro", category: "escola" },
    scissors: { label: "Tesoura", category: "escola" },
    laptop: { label: "Portátil", category: "tecnologia" },
    keyboard: { label: "Teclado", category: "tecnologia" },
    mouse: { label: "Rato", category: "tecnologia" },
    "cell phone": { label: "Telemóvel", category: "tecnologia" },
    tv: { label: "Ecrã / TV", category: "tecnologia" },
    remote: { label: "Comando", category: "tecnologia" },
    bottle: { label: "Garrafa", category: "alimentacao" },
    cup: { label: "Chávena / Copo", category: "alimentacao" },
    bowl: { label: "Taça", category: "alimentacao" },
    fork: { label: "Garfo", category: "alimentacao" },
    knife: { label: "Faca", category: "alimentacao" },
    spoon: { label: "Colher", category: "alimentacao" },
    apple: { label: "Maçã", category: "alimentacao" },
    banana: { label: "Banana", category: "alimentacao" },
    orange: { label: "Laranja", category: "alimentacao" },
    sandwich: { label: "Sandes", category: "alimentacao" },
    chair: { label: "Cadeira", category: "espaco" },
    couch: { label: "Sofá", category: "espaco" },
    bed: { label: "Cama", category: "espaco" },
    "dining table": { label: "Mesa", category: "espaco" },
    clock: { label: "Relógio", category: "espaco" },
    toothbrush: { label: "Escova de dentes", category: "higiene" },
    handbag: { label: "Mala", category: "escola" },
    umbrella: { label: "Guarda-chuva", category: "escola" }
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
