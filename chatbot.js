/**
 * Módulo do Chatbot — Olhar Amigo
 * Tutorial S4: Estrutura de conversa, Array de Intents (5+), Fallback,
 * Event Listeners (Clique e Enter), Toggle Modo Intents / Modo LLM (OpenRouter),
 * Histórico de conversa, Indicador "a escrever...", Síntese de Voz e Gestão de Modelos.
 */
(function () {
  const data = window.OLHAR_AMIGO_DATA;
  const config = window.APP_CONFIG;

  // Elementos DOM
  const chatMessagesEl = document.getElementById("chat-messages");
  const chatInputEl = document.getElementById("chat-input");
  const sendBtn = document.getElementById("send-btn");
  const typingIndicatorEl = document.getElementById("typing-indicator");

  const modeToggleBtn = document.getElementById("mode-toggle-btn");
  const modeLabelEl = document.getElementById("mode-label");
  const clearChatBtn = document.getElementById("clear-chat-btn");
  const chatProfileHintEl = document.getElementById("chat-profile-hint");

  const profileChildBtn = document.getElementById("profile-child-btn");
  const profileAdultBtn = document.getElementById("profile-adult-btn");
  const toggleSoundBtn = document.getElementById("toggle-sound-btn");
  const toggleVoiceBtn = document.getElementById("toggle-voice-btn");

  const profileIllustrationEl = document.getElementById("profile-illustration");
  const profileCardTitleEl = document.getElementById("profile-card-title");
  const profileCardDescEl = document.getElementById("profile-card-desc");

  const openCalmBtn = document.getElementById("open-calm-btn");
  const closeCalmBtn = document.getElementById("close-calm-btn");
  const calmCardEl = document.getElementById("calm-breathing-card");
  const breathCircleEl = document.getElementById("breath-circle");

  const quickChips = document.querySelectorAll(".quick-chip");

  // Modal de Configurações API
  const openSettingsBtn = document.getElementById("open-settings-btn");
  const settingsModalEl = document.getElementById("settings-modal");
  const apiKeyInputEl = document.getElementById("api-key-input");
  const modelSelectEl = document.getElementById("model-select");
  const settingsSaveBtn = document.getElementById("settings-save-btn");
  const settingsCloseBtn = document.getElementById("settings-close-btn");

  // Estado da aplicação
  let currentProfile = "child"; // "child" | "adult"
  let chatMode = "intents";     // "intents" | "llm"
  let soundEnabled = true;
  let voiceEnabled = false;
  let conversationHistory = []; // Array de histórico (Tutorial S4 Passo 7)
  let breathInterval = null;

  const STORAGE_KEY_API = "olhar_amigo_openrouter_key";
  const STORAGE_KEY_MODEL = "olhar_amigo_openrouter_model";

  /* ---------- Gestão da Chave API e Modelo ---------- */
  function getApiKey() {
    const saved = (localStorage.getItem(STORAGE_KEY_API) || "").trim();
    if (saved) return saved;

    const cfgKey = (config.OPENROUTER_API_KEY || "").trim();
    if (cfgKey && cfgKey !== "COLOCA_AQUI_A_TUA_CHAVE_OPENROUTER") {
      return cfgKey;
    }
    return "";
  }

  function getSelectedModel() {
    return localStorage.getItem(STORAGE_KEY_MODEL) || config.TEXT_MODEL || "openrouter/free";
  }

  function populateModelOptions() {
    modelSelectEl.innerHTML = "";
    config.AVAILABLE_MODELS.forEach((m) => {
      const opt = document.createElement("option");
      opt.value = m.id;
      opt.textContent = m.label;
      modelSelectEl.appendChild(opt);
    });
    modelSelectEl.value = getSelectedModel();
  }

  /* ---------- Síntese de Voz (SpeechSynthesisUtterance — Passo 7) ---------- */
  function speakText(text) {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();

    const cleanText = text.replace(/[\u{1F300}-\u{1FAFF}]/gu, "").trim();
    if (!cleanText) return;

    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = "pt-PT";
    utterance.rate = 0.95;

    const voices = window.speechSynthesis.getVoices();
    const ptVoice =
      voices.find((v) => v.lang.toLowerCase() === "pt-pt") ||
      voices.find((v) => v.lang.toLowerCase().startsWith("pt"));
    if (ptVoice) {
      utterance.voice = ptVoice;
    }

    window.speechSynthesis.speak(utterance);
  }

  /* ---------- Renderização de Mensagens ---------- */
  function addMessageToUI(sender, text, isError = false) {
    const wrapper = document.createElement("div");
    wrapper.className = `message ${isError ? "error" : sender}`;

    const meta = document.createElement("div");
    meta.className = "message-meta";

    const author = document.createElement("span");
    const time = new Date().toLocaleTimeString("pt-PT", {
      hour: "2-digit",
      minute: "2-digit"
    });
    author.textContent =
      sender === "user" ? `Tu · ${time}` : `Olhar Amigo · ${time}`;
    meta.appendChild(author);

    if (sender === "bot" && !isError && "speechSynthesis" in window) {
      const speakBtn = document.createElement("button");
      speakBtn.type = "button";
      speakBtn.className = "speak-btn";
      speakBtn.textContent = "🔊 Ouvir";
      speakBtn.title = "Ouvir esta mensagem em voz alta";
      speakBtn.addEventListener("click", () => speakText(text));
      meta.appendChild(speakBtn);
    }

    const body = document.createElement("div");
    body.textContent = text;

    wrapper.appendChild(meta);
    wrapper.appendChild(body);
    chatMessagesEl.appendChild(wrapper);
    chatMessagesEl.scrollTop = chatMessagesEl.scrollHeight;

    if (sender === "bot" && !isError && voiceEnabled) {
      speakText(text);
    }
  }

  function showTyping(show) {
    if (show) {
      typingIndicatorEl.classList.remove("hidden");
    } else {
      typingIndicatorEl.classList.add("hidden");
    }
    chatMessagesEl.scrollTop = chatMessagesEl.scrollHeight;
  }

  /* ---------- Modo Intents (Tutorial S4 Passos 2 e 4) ---------- */
  function normalizeText(text) {
    return text
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim();
  }

  function getIntentResponse(userText) {
    const normalized = normalizeText(userText);

    for (const intent of data.intents) {
      const matched = intent.keywords.some((kw) => normalized.includes(normalizeText(kw)));
      if (matched) {
        return intent.responses[currentProfile];
      }
    }

    // Fallback claro quando nenhuma intent corresponde (Passo 7)
    return currentProfile === "child"
      ? "Ainda não conheço essa pergunta nas respostas rápidas. Tenta clicar num dos botões acima ou muda para o 'Modo IA' no topo para conversarmos sobre tudo!"
      : "Essa questão não está nas respostas fixas (Modo Intents). Podes usar os atalhos acima ou ativar o 'Modo IA (OpenRouter)' no topo para uma resposta personalizada.";
  }

  /* ---------- Modo LLM via OpenRouter API (Tutorial S4 Passo 6.3) ---------- */
  function buildSystemPrompt() {
    const detectedObjects = window.OlharAmigoVision
      ? window.OlharAmigoVision.getDetectedSummary()
      : "";

    const baseRules =
      "És o Olhar Amigo, um assistente empático criado para apoiar pessoas autistas. Responde sempre em português claro, com linguagem literal (evita sarcasmo, metáforas ou expressões ambíguas), organiza tarefas em passos curtos e numerados e mantém um tom calmo e previsível.";

    const profileRules =
      currentProfile === "child"
        ? "O utilizador atual é uma criança em idade escolar. Usa frases curtas, vocabulário simples, apoio positivo e foca em organização escolar e rotinas diárias."
        : "O utilizador atual é um jovem adulto autista. Usa um tom respeitoso, direto e adulto (nunca infantilizado), focado em autonomia prática, organização da casa, refeições e preparação de saídas.";

    const visionContext = detectedObjects
      ? `Objetos atualmente visíveis na câmara/imagem: ${detectedObjects}.`
      : "Nenhum objeto está confirmado na câmara neste momento.";

    return `${baseRules} ${profileRules} ${visionContext}`;
  }

  async function callOpenRouterLLM(userText) {
    const apiKey = getApiKey();
    if (!apiKey) {
      throw new Error(
        "Chave API OpenRouter não configurada. Clica em 'API & Modelos' no topo ou edita o ficheiro config.js."
      );
    }

    const messagesPayload = [
      { role: "system", content: buildSystemPrompt() },
      ...conversationHistory.slice(-10),
      { role: "user", content: userText }
    ];

    const response = await fetch(config.OPENROUTER_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
        "HTTP-Referer": window.location.origin,
        "X-Title": "Olhar Amigo"
      },
      body: JSON.stringify({
        model: getSelectedModel(),
        messages: messagesPayload
      })
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      if (response.status === 401 || response.status === 403) {
        throw new Error("Chave API inválida ou sem permissão (erro 401/403).");
      }
      throw new Error(errData.error?.message || `Erro HTTP ${response.status}`);
    }

    const json = await response.json();
    const reply = json.choices?.[0]?.message?.content?.trim();
    if (!reply) {
      throw new Error("A API respondeu sem conteúdo de texto.");
    }
    return reply;
  }

  /* ---------- Envio de Mensagens (Decisão Intents vs LLM) ---------- */
  async function handleSendMessage(customText = null) {
    const text = (customText !== null ? customText : chatInputEl.value).trim();
    if (!text) return;

    if (customText === null) {
      chatInputEl.value = "";
    }

    addMessageToUI("user", text);
    conversationHistory.push({ role: "user", content: text });

    const norm = normalizeText(text);
    if (norm.includes("calma") || norm.includes("nervos") || norm.includes("pausa") || norm.includes("sobrecarreg")) {
      openCalmBreathing();
    }

    if (chatMode === "intents") {
      showTyping(true);
      setTimeout(() => {
        const reply = getIntentResponse(text);
        conversationHistory.push({ role: "assistant", content: reply });
        showTyping(false);
        addMessageToUI("bot", reply);
      }, 320);
      return;
    }

    // Modo LLM (IA Real)
    sendBtn.disabled = true;
    showTyping(true);
    try {
      const reply = await callOpenRouterLLM(text);
      conversationHistory.push({ role: "assistant", content: reply });
      addMessageToUI("bot", reply);
    } catch (err) {
      console.error("Erro no Modo LLM:", err);
      addMessageToUI(
        "bot",
        `Não foi possível obter resposta da IA (${err.message}). Podes verificar a ligação/chave ou alternar para o Modo Intents.`,
        true
      );
    } finally {
      showTyping(false);
      sendBtn.disabled = false;
      chatInputEl.focus();
    }
  }

  /* ---------- Troca de Modo, Perfil e Controlos Sensoriais ---------- */
  function updateProfileCard(profile) {
    document.body.dataset.theme = profile;

    if (profile === "child") {
      profileCardTitleEl.textContent = "Modo Criança Ativo";
      profileCardDescEl.textContent =
        "Passos simples e claros para organizar a mochila e a secretária com tranquilidade.";
      profileIllustrationEl.innerHTML =
        '<img src="assets/modo-crianca.png" alt="Ilustração do Modo Criança" />';
    } else {
      profileCardTitleEl.textContent = "Modo Jovem Adulto Ativo";
      profileCardDescEl.textContent =
        "Foco calmo e organização direta para gerir tarefas, refeições e saídas com autonomia.";
      profileIllustrationEl.innerHTML =
        '<img src="assets/modo-jovem-adulto.png" alt="Ilustração do Modo Jovem Adulto" />';
    }
  }

  function openCalmBreathing() {
    calmCardEl.classList.remove("hidden");
    if (breathInterval) return;

    const phases = ["Inspira (4s)", "Mantém (4s)", "Expira (4s)"];
    let idx = 0;
    breathCircleEl.textContent = phases[0];

    breathInterval = setInterval(() => {
      idx = (idx + 1) % phases.length;
      breathCircleEl.textContent = phases[idx];
    }, 4000);
  }

  function closeCalmBreathing() {
    calmCardEl.classList.add("hidden");
    if (breathInterval) {
      clearInterval(breathInterval);
      breathInterval = null;
    }
  }

  function toggleChatMode() {
    if (chatMode === "intents") {
      chatMode = "llm";
      modeToggleBtn.className = "mode-toggle llm";
      modeLabelEl.textContent = "✨ Modo IA (OpenRouter)";
      addMessageToUI(
        "bot",
        "Modo IA ativado! Agora respondo de forma aberta usando a OpenRouter API e o contexto da conversa."
      );
    } else {
      chatMode = "intents";
      modeToggleBtn.className = "mode-toggle intents";
      modeLabelEl.textContent = "⚡ Modo Intents (Fixo)";
      addMessageToUI(
        "bot",
        "Modo Intents ativado! Agora uso respostas rápidas, previsíveis e sem gastar API."
      );
    }
  }

  function setProfile(profile) {
    currentProfile = profile;
    updateProfileCard(profile);

    if (profile === "child") {
      profileChildBtn.classList.add("active");
      profileAdultBtn.classList.remove("active");
      chatProfileHintEl.textContent = "Modo Criança: linguagem simples e passos curtos";
    } else {
      profileAdultBtn.classList.add("active");
      profileChildBtn.classList.remove("active");
      chatProfileHintEl.textContent = "Modo Jovem Adulto: apoio direto e prático para autonomia";
    }

    if (window.OlharAmigoVision) {
      window.OlharAmigoVision.selectMissionForProfile(profile);
    }

    addMessageToUI(
      "bot",
      profile === "child"
        ? "Perfil mudado para Criança (Escolar). Vamos organizar as tuas tarefas com calma!"
        : "Perfil mudado para Jovem Adulto. Estou pronto para ajudar na tua rotina e autonomia."
    );
  }

  function startWelcomeConversation() {
    chatMessagesEl.innerHTML = "";
    conversationHistory = [];
    addMessageToUI(
      "bot",
      "Olá! Sou o Olhar Amigo.\nPodes falar comigo no Modo Intents (respostas rápidas) ou mudar para o Modo IA no topo.\nÀ esquerda podes ativar a câmara ou carregar uma imagem para completar missões visuais!"
    );
  }

  /* ---------- Event Listeners (Tutorial S4 Passo 3) ---------- */
  sendBtn.addEventListener("click", () => handleSendMessage());

  chatInputEl.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleSendMessage();
    }
  });

  modeToggleBtn.addEventListener("click", toggleChatMode);
  clearChatBtn.addEventListener("click", startWelcomeConversation);

  profileChildBtn.addEventListener("click", () => setProfile("child"));
  profileAdultBtn.addEventListener("click", () => setProfile("adult"));

  openCalmBtn.addEventListener("click", openCalmBreathing);
  closeCalmBtn.addEventListener("click", closeCalmBreathing);

  toggleSoundBtn.addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    toggleSoundBtn.classList.toggle("active", soundEnabled);
    toggleSoundBtn.setAttribute("aria-pressed", String(soundEnabled));
    toggleSoundBtn.textContent = soundEnabled ? "🔔 Som Suave: ON" : "🔕 Som Suave: OFF";
  });

  toggleVoiceBtn.addEventListener("click", () => {
    voiceEnabled = !voiceEnabled;
    toggleVoiceBtn.classList.toggle("active", voiceEnabled);
    toggleVoiceBtn.setAttribute("aria-pressed", String(voiceEnabled));
    toggleVoiceBtn.textContent = voiceEnabled ? "🗣️ Voz: ON" : "🗣️ Voz: OFF";
    if (!voiceEnabled && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  });

  quickChips.forEach((chip) => {
    chip.addEventListener("click", () => {
      if (chip.dataset.action === "describe") {
        if (window.OlharAmigoVision) {
          window.OlharAmigoVision.describeSceneWithAI();
        }
      } else if (chip.dataset.prompt) {
        handleSendMessage(chip.dataset.prompt);
      }
    });
  });

  // Modal de Configurações API
  openSettingsBtn.addEventListener("click", () => {
    populateModelOptions();
    apiKeyInputEl.value = localStorage.getItem(STORAGE_KEY_API) || "";
    settingsModalEl.classList.remove("hidden");
  });

  settingsCloseBtn.addEventListener("click", () => {
    settingsModalEl.classList.add("hidden");
  });

  settingsSaveBtn.addEventListener("click", () => {
    const newKey = apiKeyInputEl.value.trim();
    if (newKey) {
      localStorage.setItem(STORAGE_KEY_API, newKey);
    } else {
      localStorage.removeItem(STORAGE_KEY_API);
    }
    localStorage.setItem(STORAGE_KEY_MODEL, modelSelectEl.value);
    settingsModalEl.classList.add("hidden");
    addMessageToUI("bot", "Configurações da OpenRouter guardadas para este navegador!");
  });

  // Ponte global para vision.js
  window.OlharAmigoBridge = {
    getProfile: () => currentProfile,
    getApiKey,
    getSelectedModel,
    isSoundEnabled: () => soundEnabled,
    postVisionMessageToChat(text, isError = false) {
      if (!isError) {
        conversationHistory.push({ role: "assistant", content: text });
      }
      addMessageToUI("bot", text, isError);
    }
  };

  // Inicialização
  updateProfileCard(currentProfile);
  populateModelOptions();
  startWelcomeConversation();
})();
