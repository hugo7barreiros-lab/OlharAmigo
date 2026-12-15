# Olhar Amigo — Assistente Visual e de Rotinas

Projeto final desenvolvido para apoiar **crianças autistas em idade escolar** (organização e compreensão de tarefas) e **jovens adultos autistas** (autonomia no dia a dia), combinando **Chatbot com Intents + LLM (OpenRouter)** e **Visão Computacional no Browser (TensorFlow.js + COCO-SSD)**.

## Funcionalidades Principais
- **Dois Perfis Adaptativos:** **Criança (Escolar)** e **Jovem Adulto**, com mudança automática de tema visual calmo, linguagem e missões.
- **Chatbot Dual (Modo Intents / Modo IA):**
  - **Modo Intents (Fixo):** 8 *intents* estruturadas com *fallback* amigável para respostas rápidas e previsíveis.
  - **Modo IA (OpenRouter):** integração `async/await` + `fetch` + `try/catch` com histórico de conversa e troca de modelos.
  - **Acessibilidade:** indicador `"a escrever..."`, leitura por voz (`SpeechSynthesisUtterance`), atalhos rápidos e widget visual de **Pausa Calma 4-4-4**.
- **Visão Computacional em Tempo Real:**
  - Câmara via `getUserMedia` + *loop* `requestAnimationFrame` com aviso de **consentimento RGPD**.
  - Alternativa de **Carregar Imagem** local.
  - Deteção **COCO-SSD** com filtro de confiança mínima (`>50%`), cores diferentes por categoria, som suave opcional e **Missões Visuais** (checklist automática).
  - **Descrever Cena com IA:** envia o *frame* atual para o modelo de visão na OpenRouter e publica a orientação diretamente no chat.

## Estrutura do Projeto
- `index.html` — Interface unificada e modais (RGPD e Configurações API).
- `styles.css` — Design sensorialmente amigável (*autism-friendly UI*) com dois temas.
- `config.js` — Configuração pública da OpenRouter API e modelos disponíveis.
- `config.local.js` — *(Ignorado pelo Git)* Ficheiro opcional para guardar a chave privada localmente.
- `intents.js` — Array de *intents*, missões visuais e tradução COCO-SSD para português.
- `vision.js` — Lógica de câmara, deteção de objetos, missões e visão IA.
- `chatbot.js` — Lógica de conversa, perfis, voz e respiração guiada.
- `assets/` — Ilustrações dos modos Criança e Jovem Adulto.
- `Iniciar_Olhar_Amigo.bat` e `server.ps1` — Arranque automático em `http://localhost:8080`.

## Como executar no Windows
1. Faz duplo clique em **`Iniciar_Olhar_Amigo.bat`**.
2. O servidor local arranca e abre o **Olhar Amigo** no navegador.
3. Mantém a janela do terminal aberta enquanto utilizas a aplicação.

## Como configurar a Chave API OpenRouter
1. Cria uma chave gratuita em [openrouter.ai/keys](https://openrouter.ai/keys).
2. Clica em **⚙️ API & Modelos** dentro da aplicação e cola a chave, **ou** cria um ficheiro `config.local.js` (já listado no `.gitignore`) com:
   ```js
   if (window.APP_CONFIG) {
     window.APP_CONFIG.OPENROUTER_API_KEY = "sk-or-v1-...";
   }
   ```
   *(Nunca faças commit da tua chave API real no GitHub!)*
