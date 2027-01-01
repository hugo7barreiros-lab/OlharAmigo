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
  const micBtn = document.getElementById("mic-btn");
  const micBtnLabel = document.getElementById("mic-btn-label");
  const voiceStatusBarEl = document.getElementById("voice-status-bar");
  const voiceStatusTextEl = document.getElementById("voice-status-text");
  const voiceCancelBtn = document.getElementById("voice-cancel-btn");
  const sendBtn = document.getElementById("send-btn");
  const typingIndicatorEl = document.getElementById("typing-indicator");

  const modeIntentsBtn = document.getElementById("mode-intents-btn");
  const modeLlmBtn = document.getElementById("mode-llm-btn");
  const clearChatBtn = document.getElementById("clear-chat-btn");
  const chatProfileHintEl = document.getElementById("chat-profile-hint");

  const profileChildBtn = document.getElementById("profile-child-btn");
  const profileAdultBtn = document.getElementById("profile-adult-btn");
  const toggleSoundBtn = document.getElementById("toggle-sound-btn");
  const toggleVoiceBtn = document.getElementById("toggle-voice-btn");

  const profileIllustrationEl = document.getElementById("profile-illustration");
  const profileCardTitleEl = document.getElementById("profile-card-title");
  const profileCardDescEl = document.getElementById("profile-card-desc");
  const voiceWavePillEl = document.getElementById("voice-wave-pill");
  const voiceWaveLabelEl = document.getElementById("voice-wave-label");

  const openCalmBtn = document.getElementById("open-calm-btn");
  const closeCalmBtn = document.getElementById("close-calm-btn");
  const calmMusicBtn = document.getElementById("calm-music-btn");
  const calmCardEl = document.getElementById("calm-breathing-card");
  const breathBalloonEl = document.getElementById("breath-balloon");
  const breathCircleEl = document.getElementById("breath-circle");

  const quickPromptsEl = document.getElementById("quick-prompts");

  // Modal de Configurações API
  const openSettingsBtn = document.getElementById("open-settings-btn");
  const settingsModalEl = document.getElementById("settings-modal");
  const apiKeyInputEl = document.getElementById("api-key-input");
  const modelSelectEl = document.getElementById("model-select");
  const settingsSaveBtn = document.getElementById("settings-save-btn");
  const settingsCloseBtn = document.getElementById("settings-close-btn");

  // Modal de Guia de Comandos de Voz
  const voiceHelpBtn = document.getElementById("voice-help-btn");
  const voiceHelpModalEl = document.getElementById("voice-help-modal");
  const voiceHelpCloseBtn = document.getElementById("voice-help-close-btn");

  // Modal e Ecrã de Saída
  const exitAppBtn = document.getElementById("exit-app-btn");
  const exitModalEl = document.getElementById("exit-modal");
  const exitCancelBtn = document.getElementById("exit-cancel-btn");
  const exitConfirmBtn = document.getElementById("exit-confirm-btn");
  const goodbyeScreenEl = document.getElementById("goodbye-screen");

  // Estado da aplicação
  let currentProfile = "child"; // "child" | "adult"
  let chatMode = "intents";     // "intents" | "llm"
  let soundEnabled = true;
  let voiceEnabled = false;
  let conversationHistory = []; // Array de histórico (Tutorial S4 Passo 7)
  let breathInterval = null;
  let currentBreathPhaseIdx = 0;
  let calmMusicEnabled = true;
  let calmAudioCtx = null;
  let calmMasterGain = null;
  let speakNextVisionReply = false;
  let isListening = false;
  let recognition = null;
  let voiceSilenceTimer = null;
  let voiceFinalText = "";
  let voiceLatestText = "";
  const VOICE_SILENCE_MS = 1500;
  let calmScheduledNodes = [];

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

  /* ---------- Síntese de Voz com Pausar / Retomar / Parar (Passo 7) ---------- */
  let activeSpeechControls = null;

  function setVoiceWaveState(mode) {
    if (!voiceWavePillEl) return;
    voiceWavePillEl.classList.remove("hidden", "speaking", "paused", "listening");

    if (mode === "speaking") {
      voiceWavePillEl.classList.add("speaking");
      if (voiceWaveLabelEl) voiceWaveLabelEl.textContent = "A falar...";
    } else if (mode === "paused") {
      voiceWavePillEl.classList.add("speaking", "paused");
      if (voiceWaveLabelEl) voiceWaveLabelEl.textContent = "Em pausa";
    } else if (mode === "listening") {
      voiceWavePillEl.classList.add("listening");
      if (voiceWaveLabelEl) voiceWaveLabelEl.textContent = "A ouvir-te...";
    } else {
      voiceWavePillEl.classList.add("hidden");
    }
  }

  function stopAllSpeech() {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    if (activeSpeechControls) {
      activeSpeechControls.setState("idle");
      activeSpeechControls = null;
    }
    if (!isListening) {
      setVoiceWaveState("idle");
    }
  }

  function speakText(text, controls = null) {
    if (!("speechSynthesis" in window)) return;
    stopAllSpeech();

    const cleanText = text.replace(/[\u{1F300}-\u{1FAFF}]/gu, "").trim();
    if (!cleanText) return;

    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = "pt-PT";
    utterance.rate = 0.95;
    utterance.volume = 1;

    const voices = window.speechSynthesis.getVoices();
    const ptVoice =
      voices.find((v) => v.lang.toLowerCase() === "pt-pt") ||
      voices.find((v) => v.lang.toLowerCase().startsWith("pt"));
    if (ptVoice) {
      utterance.voice = ptVoice;
    }

    if (controls) {
      activeSpeechControls = controls;
      controls.setState("speaking");
    }
    setVoiceWaveState("speaking");

    utterance.onpause = () => {
      if (controls && activeSpeechControls === controls) controls.setState("paused");
      setVoiceWaveState("paused");
    };
    utterance.onresume = () => {
      if (controls && activeSpeechControls === controls) controls.setState("speaking");
      setVoiceWaveState("speaking");
    };
    utterance.onend = () => {
      if (controls && activeSpeechControls === controls) {
        controls.setState("idle");
        activeSpeechControls = null;
      }
      if (!isListening) {
        setVoiceWaveState("idle");
      }
    };
    utterance.onerror = () => {
      if (controls && activeSpeechControls === controls) {
        controls.setState("idle");
        activeSpeechControls = null;
      }
      if (!isListening) {
        setVoiceWaveState("idle");
      }
    };

    window.speechSynthesis.speak(utterance);
  }

  /* ---------- Renderização de Mensagens ---------- */
  function addMessageToUI(sender, text, isError = false, forceSpeak = false) {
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

    let speechControls = null;
    if (sender === "bot" && !isError && "speechSynthesis" in window) {
      const controlsWrap = document.createElement("div");
      controlsWrap.className = "speech-controls";

      const speakBtn = document.createElement("button");
      speakBtn.type = "button";
      speakBtn.className = "speak-btn";
      speakBtn.textContent = "🔊 Ouvir";
      speakBtn.title = "Ouvir esta mensagem em voz alta";

      const pauseBtn = document.createElement("button");
      pauseBtn.type = "button";
      pauseBtn.className = "speak-btn active-speech hidden";
      pauseBtn.textContent = "⏸️ Pausar";
      pauseBtn.title = "Pausar ou retomar a leitura";

      const stopBtn = document.createElement("button");
      stopBtn.type = "button";
      stopBtn.className = "speak-btn stop-speech hidden";
      stopBtn.textContent = "⏹️ Parar";
      stopBtn.title = "Interromper a fala";

      speechControls = {
        setState(state) {
          if (state === "idle") {
            speakBtn.classList.remove("hidden");
            pauseBtn.classList.add("hidden");
            stopBtn.classList.add("hidden");
          } else if (state === "speaking") {
            speakBtn.classList.add("hidden");
            pauseBtn.classList.remove("hidden");
            pauseBtn.textContent = "⏸️ Pausar";
            stopBtn.classList.remove("hidden");
          } else if (state === "paused") {
            speakBtn.classList.add("hidden");
            pauseBtn.classList.remove("hidden");
            pauseBtn.textContent = "▶️ Retomar";
            stopBtn.classList.remove("hidden");
          }
        }
      };

      speakBtn.addEventListener("click", () => speakText(text, speechControls));

      pauseBtn.addEventListener("click", () => {
        if (!("speechSynthesis" in window)) return;
        if (window.speechSynthesis.paused) {
          window.speechSynthesis.resume();
          speechControls.setState("speaking");
          setVoiceWaveState("speaking");
        } else if (window.speechSynthesis.speaking) {
          window.speechSynthesis.pause();
          speechControls.setState("paused");
          setVoiceWaveState("paused");
        } else {
          stopAllSpeech();
        }
      });

      stopBtn.addEventListener("click", stopAllSpeech);

      controlsWrap.appendChild(speakBtn);
      controlsWrap.appendChild(pauseBtn);
      controlsWrap.appendChild(stopBtn);
      meta.appendChild(controlsWrap);
    }

    const body = document.createElement("div");
    body.textContent = text;

    wrapper.appendChild(meta);
    wrapper.appendChild(body);
    chatMessagesEl.appendChild(wrapper);
    chatMessagesEl.scrollTop = chatMessagesEl.scrollHeight;

    if (sender === "bot" && !isError && (voiceEnabled || forceSpeak)) {
      speakText(text, speechControls);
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
      : "Essa questão não está nas respostas fixas. Podes usar os atalhos acima ou ativar a 'Conversa Livre (IA)' no topo para uma resposta personalizada.";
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

    const selectedModel = getSelectedModel();
    const fallbacks = Array.isArray(config.FREE_FALLBACK_MODELS)
      ? config.FREE_FALLBACK_MODELS
      : [];
    const candidateModels = [...new Set([selectedModel, ...fallbacks])];

    let lastError = null;
    for (const candidateModel of candidateModels) {
      const response = await fetch(config.OPENROUTER_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
          "HTTP-Referer": window.location.origin,
          "X-Title": "Olhar Amigo"
        },
        body: JSON.stringify({
          model: candidateModel,
          messages: messagesPayload
        })
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        if (response.status === 401 || response.status === 403) {
          throw new Error("Chave API inválida ou sem permissão (erro 401/403).");
        }
        lastError = new Error(errData.error?.message || `Erro HTTP ${response.status}`);
        continue;
      }

      const json = await response.json();
      const reply = json.choices?.[0]?.message?.content?.trim();
      if (reply) {
        return reply;
      }
      lastError = new Error("A API respondeu sem conteúdo de texto.");
    }

    throw lastError || new Error("Nenhum modelo gratuito respondeu neste momento.");
  }

  /* ---------- Envio de Mensagens (Decisão Intents vs LLM) ---------- */
  async function handleSendMessage(customText = null, options = {}) {
    const forceSpeak = Boolean(options && options.forceSpeak);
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
        addMessageToUI("bot", reply, false, forceSpeak);
      }, 320);
      return;
    }

    // Modo LLM (IA Real)
    sendBtn.disabled = true;
    showTyping(true);
    try {
      const reply = await callOpenRouterLLM(text);
      conversationHistory.push({ role: "assistant", content: reply });
      addMessageToUI("bot", reply, false, forceSpeak);
    } catch (err) {
      console.error("Erro no Modo LLM:", err);
      addMessageToUI(
        "bot",
        `Não foi possível obter resposta da IA (${err.message}). Podes verificar a ligação/chave ou alternar para Respostas Fixas.`,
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
        "Passos simples e claros para a rotina da manhã, mochila e organização com tranquilidade.";
      profileIllustrationEl.innerHTML = `
        <svg viewBox="0 0 112 78" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="child-room-rainbow" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#FFF0EB"/>
              <stop offset="35%" stop-color="#FFF8DF"/>
              <stop offset="70%" stop-color="#E7F9F1"/>
              <stop offset="100%" stop-color="#EAF2FF"/>
            </linearGradient>
          </defs>
          <!-- Quarto acolhedor e colorido -->
          <rect width="112" height="78" fill="url(#child-room-rainbow)"/>
          <rect x="0" y="0" width="22" height="60" fill="#BFE8FA"/>
          <polygon class="scene-sun" points="16,4 46,54 16,54" fill="#FFE89E" opacity="0.65"/>
          <rect x="18" y="0" width="11" height="60" fill="#6EC2BD" opacity="0.55"/>
          <!-- Banderola colorida -->
          <path d="M68 2 Q88 12 108 2" stroke="#9AA5B1" stroke-width="0.9" fill="none"/>
          <polygon points="74,4 79,5 76,10" fill="#FF7B89"/>
          <polygon points="84,6 89,6 86.5,11.5" fill="#FFD15C"/>
          <polygon points="94,5 99,4 97,9.5" fill="#4DB8A8"/>
          <!-- Prateleira com livros coloridos -->
          <rect x="33" y="16" width="33" height="3.5" rx="1.5" fill="#C98A52"/>
          <rect x="36" y="7" width="4.5" height="9" rx="1" fill="#F05D5E"/>
          <rect x="42" y="8" width="4.5" height="8" rx="1" fill="#3B82F6"/>
          <rect x="48" y="6" width="4.5" height="10" rx="1" fill="#F5B731"/>
          <rect x="57" y="9" width="6" height="7" rx="1.5" fill="#E67E5A"/>
          <circle cx="60" cy="7" r="3.2" fill="#38A169"/>
          <!-- Menina à esquerda -->
          <g class="scene-breathe">
            <path d="M17 56C17 45.5 22.5 41.5 29.5 41.5C36.5 41.5 40 45.5 40 56" fill="#FF7B89" stroke="#24313D" stroke-width="1"/>
            <path d="M24 42.5C26.5 45 31.5 45 34 42.5" stroke="#FFE066" stroke-width="1.6" stroke-linecap="round"/>
            <circle cx="29" cy="31" r="8.6" fill="#3A3648"/>
            <circle cx="29.3" cy="32.2" r="7" fill="#FFD4B2" stroke="#24313D" stroke-width="0.9"/>
            <path d="M22.3 30.8C23.3 26.2 27 24.8 31 24.8C34.5 24.8 36.2 27.3 36.2 30.8C34 28.5 31.5 27.8 28.5 28.2C26 28.8 24 29.5 22.3 30.8Z" fill="#3A3648"/>
            <g class="scene-eye">
              <circle cx="26.8" cy="32.2" r="1.8" fill="#FFFFFF" stroke="#24313D" stroke-width="0.7"/>
              <circle cx="27" cy="32.3" r="1" fill="#24313D"/>
              <circle cx="31.8" cy="32.2" r="1.8" fill="#FFFFFF" stroke="#24313D" stroke-width="0.7"/>
              <circle cx="32" cy="32.3" r="1" fill="#24313D"/>
            </g>
            <circle cx="24.5" cy="34.6" r="1.2" fill="#FF8FA3" opacity="0.75"/>
            <circle cx="34.1" cy="34.6" r="1.2" fill="#FF8FA3" opacity="0.75"/>
            <path d="M27.6 35.6C28.8 36.7 30.4 36.7 31.4 35.6" stroke="#8F3D2E" stroke-width="1.2" stroke-linecap="round"/>
          </g>
          <!-- Menino à direita -->
          <g class="scene-breathe">
            <path d="M72 56C72 45.5 77 41.5 84 41.5C91 41.5 94 45.5 94 56" fill="#3B82F6" stroke="#24313D" stroke-width="1"/>
            <path d="M74 47H92M73 51H93" stroke="#FFE066" stroke-width="1.6"/>
            <circle cx="83" cy="32" r="7.2" fill="#FFD4B2" stroke="#24313D" stroke-width="0.9"/>
            <path d="M75.5 30.5C76 24.8 79.5 22.3 83.5 22.3C87.5 22.3 90.8 24.8 90.8 30.5C88.5 27.6 85.8 26.8 82.8 27C80 27.2 77.5 28.3 75.5 30.5Z" fill="#9C6B3F"/>
            <g class="scene-eye">
              <circle cx="80.5" cy="32" r="1.8" fill="#FFFFFF" stroke="#24313D" stroke-width="0.7"/>
              <circle cx="80.7" cy="32.1" r="1" fill="#24313D"/>
              <circle cx="85.5" cy="32" r="1.8" fill="#FFFFFF" stroke="#24313D" stroke-width="0.7"/>
              <circle cx="85.7" cy="32.1" r="1" fill="#24313D"/>
            </g>
            <circle cx="78.2" cy="34.5" r="1.1" fill="#FF8FA3" opacity="0.75"/>
            <circle cx="87.8" cy="34.5" r="1.1" fill="#FF8FA3" opacity="0.75"/>
            <path d="M81.2 35.4C82.2 36.4 83.8 36.4 84.8 35.4" stroke="#8F3D2E" stroke-width="1.2" stroke-linecap="round"/>
          </g>
          <!-- Corujinha colorida e mochila -->
          <g class="scene-owl-head">
            <ellipse cx="52" cy="37.5" rx="8.6" ry="9" fill="#8A63C9" stroke="#24313D" stroke-width="0.9"/>
            <circle cx="48.8" cy="34.5" r="3.2" fill="#FFF8E7"/>
            <circle cx="55.2" cy="34.5" r="3.2" fill="#FFF8E7"/>
            <g class="scene-eye">
              <circle cx="48.8" cy="34.5" r="1.35" fill="#24313D"/>
              <circle cx="55.2" cy="34.5" r="1.35" fill="#24313D"/>
            </g>
            <polygon points="50.8,36.8 53.2,36.8 52,39.2" fill="#F59E0B"/>
          </g>
          <rect x="49" y="39" width="16" height="15" rx="5" fill="#2EB88B" stroke="#24313D" stroke-width="0.9"/>
          <rect x="52" y="45" width="10" height="6.5" rx="2" fill="#FFD15C"/>
          <!-- Mesa e garrafa -->
          <rect x="68" y="41.5" width="5.8" height="12" rx="2" fill="#38BDF8" stroke="#24313D" stroke-width="0.8"/>
          <rect x="69.5" y="39.5" width="2.8" height="2" fill="#0284C7"/>
          <rect x="19" y="53" width="74" height="5" rx="2" fill="#D48C46" stroke="#8C5622" stroke-width="0.7"/>
          <rect x="24" y="58" width="4" height="16" fill="#BA7738"/>
          <rect x="84" y="58" width="4" height="16" fill="#BA7738"/>
          <rect x="0" y="72" width="112" height="6" fill="#F5E5C0"/>
        </svg>`;
    } else {
      profileCardTitleEl.textContent = "Modo Jovem Adulto Ativo";
      profileCardDescEl.textContent =
        "Foco calmo e organização direta para gerir tarefas, refeições e saídas com autonomia.";
      profileIllustrationEl.innerHTML = `
        <svg viewBox="0 0 112 78" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="adult-room-rainbow" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#EEF3FF"/>
              <stop offset="50%" stop-color="#EFFAF6"/>
              <stop offset="100%" stop-color="#FDF2F4"/>
            </linearGradient>
          </defs>
          <!-- Fundo arco-íris suave -->
          <rect width="112" height="78" fill="url(#adult-room-rainbow)"/>
          <ellipse cx="56" cy="66" rx="44" ry="8" fill="#CBE7DF"/>
          <!-- Ondas musicais coloridas -->
          <g class="scene-wave">
            <path d="M4 34C24 22 42 42 62 34C80 27 94 22 108 28" stroke="#7CC6FE" stroke-width="5" stroke-linecap="round"/>
            <path d="M4 40C24 28 42 48 62 40C80 33 94 28 108 34" stroke="#5ED3B3" stroke-width="4.5" stroke-linecap="round"/>
            <path d="M4 45.5C24 33.5 42 53.5 62 45.5C80 38.5 94 33.5 108 39.5" stroke="#FF9B7D" stroke-width="3.5" stroke-linecap="round"/>
          </g>
          <!-- Notas musicais a flutuar -->
          <g class="scene-note">
            <circle cx="25" cy="24" r="2.3" fill="#3B6FD8"/>
            <path d="M27 24V16L32 15V22" stroke="#3B6FD8" stroke-width="1.5" stroke-linecap="round"/>
            <circle cx="30.2" cy="22.5" r="2.1" fill="#3B6FD8"/>
          </g>
          <g class="scene-note delay">
            <circle cx="85" cy="20" r="2.2" fill="#F26B5B"/>
            <path d="M87 20V13L91 14" stroke="#F26B5B" stroke-width="1.5" stroke-linecap="round"/>
          </g>
          <!-- Plantas -->
          <rect x="14" y="54" width="10" height="10" rx="2" fill="#E6A57E"/>
          <path d="M16 54L14 42L18 49L20 40L22 50L25 43L22 54Z" fill="#34A876"/>
          <circle cx="92" cy="60" r="5" fill="#46B88D"/>
          <circle cx="94" cy="48" r="6" fill="#2E9E76" opacity="0.9"/>
          <circle cx="86" cy="51" r="4.5" fill="#5CCB9F" opacity="0.95"/>
          <!-- Jovem adulta colorida com auscultadores -->
          <g class="scene-breathe">
            <ellipse cx="47" cy="62" rx="11" ry="4.5" fill="#2B3D5B"/>
            <ellipse cx="65" cy="62" rx="11" ry="4.5" fill="#2B3D5B"/>
            <path d="M44 58C44 45 48 40 56 40C64 40 68 45 68 58H44Z" fill="#3B6FD8" stroke="#1E2D3D" stroke-width="0.9"/>
            <path d="M51 41L56 46L61 41" stroke="#6CE5C5" stroke-width="1.6" stroke-linecap="round"/>
            <circle cx="62" cy="22" r="5" fill="#5A453B"/>
            <circle cx="56" cy="28" r="8.6" fill="#FFD1AE" stroke="#1E2D3D" stroke-width="0.8"/>
            <path d="M47.4 27C48 21 52 18.5 56.5 18.5C61 18.5 64.5 21.5 64.5 27C62 24 59.5 23 56 23.2C52.5 23.4 49.5 24.8 47.4 27Z" fill="#5A453B"/>
            <path d="M47 28C47 21.5 51 17.5 56 17.5C61 17.5 65 21.5 65 28" stroke="#FF6B6B" stroke-width="2.5" stroke-linecap="round"/>
            <rect x="45.2" y="25.5" width="3.2" height="6.5" rx="1.6" fill="#FF6B6B" stroke="#1E2D3D" stroke-width="0.9"/>
            <rect x="63.6" y="25.5" width="3.2" height="6.5" rx="1.6" fill="#FF6B6B" stroke="#1E2D3D" stroke-width="0.9"/>
            <g class="scene-eye">
              <circle cx="53.1" cy="28.6" r="1.7" fill="#FFFFFF" stroke="#1E2D3D" stroke-width="0.6"/>
              <circle cx="53.2" cy="28.7" r="0.95" fill="#1E2D3D"/>
              <circle cx="58.9" cy="28.6" r="1.7" fill="#FFFFFF" stroke="#1E2D3D" stroke-width="0.6"/>
              <circle cx="59" cy="28.7" r="0.95" fill="#1E2D3D"/>
            </g>
            <path d="M54.2 32.2C55.2 33 56.8 33 57.8 32.2" stroke="#9B5640" stroke-width="1.15" stroke-linecap="round"/>
          </g>
          <rect x="29" y="59" width="6.5" height="6" rx="1.5" fill="#FF7B54"/>
        </svg>`;
    }
  }

  function ensureCalmAudio() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    if (!calmAudioCtx) {
      calmAudioCtx = new AudioContextClass();
    }
    if (calmAudioCtx.state === "suspended") {
      calmAudioCtx.resume().catch(() => {});
    }
    if (!calmMasterGain) {
      calmMasterGain = calmAudioCtx.createGain();
      calmMasterGain.gain.setValueAtTime(1.35, calmAudioCtx.currentTime);

      const compressor = calmAudioCtx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-4, calmAudioCtx.currentTime);
      compressor.knee.setValueAtTime(10, calmAudioCtx.currentTime);
      compressor.ratio.setValueAtTime(6, calmAudioCtx.currentTime);
      compressor.attack.setValueAtTime(0.005, calmAudioCtx.currentTime);
      compressor.release.setValueAtTime(0.18, calmAudioCtx.currentTime);

      calmMasterGain.connect(compressor);
      compressor.connect(calmAudioCtx.destination);
    }
    return calmAudioCtx;
  }

  document.addEventListener("pointerdown", ensureCalmAudio, { passive: true });

  function stopCalmMusic() {
    if (calmAudioCtx && calmMasterGain) {
      const now = calmAudioCtx.currentTime;
      calmMasterGain.gain.cancelScheduledValues(now);
      calmMasterGain.gain.setValueAtTime(calmMasterGain.gain.value, now);
      calmMasterGain.gain.linearRampToValueAtTime(0.0001, now + 0.18);
    }
    const nodesToStop = calmScheduledNodes.slice();
    calmScheduledNodes = [];
    setTimeout(() => {
      nodesToStop.forEach((osc) => {
        try {
          osc.stop();
          osc.disconnect();
        } catch {
          // Já parado
        }
      });
    }, 200);
  }

  function playCalmStarSparkles(ctx, startTime, stars) {
    stars.forEach((s) => {
      const t0 = startTime + s.offset;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(s.freq, t0);

      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(s.gain, t0 + 0.035);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + s.dur);

      osc.connect(g);
      g.connect(calmMasterGain);
      osc.start(t0);
      osc.stop(t0 + s.dur + 0.05);
      calmScheduledNodes.push(osc);
    });
  }

  function playCalmPhaseMusic(phaseIdx) {
    if (!calmMusicEnabled || !soundEnabled || calmCardEl.classList.contains("hidden")) {
      return;
    }
    const ctx = ensureCalmAudio();
    if (!ctx || !calmMasterGain) return;

    const startStars = () => {
      if (!calmMusicEnabled || !soundEnabled || calmCardEl.classList.contains("hidden")) {
        return;
      }
      const now = ctx.currentTime;
      calmMasterGain.gain.cancelScheduledValues(now);
      calmMasterGain.gain.setValueAtTime(1.35, now);

      if (phaseIdx === 0) {
        // Inspira (4s): estrelas cristalinas a subir suavemente
        playCalmStarSparkles(ctx, now, [
          { freq: 1318.51, offset: 0.15, dur: 1.15, gain: 0.25 }, // Mi6
          { freq: 1567.98, offset: 1.05, dur: 1.15, gain: 0.27 }, // Sol6
          { freq: 1975.53, offset: 1.95, dur: 1.20, gain: 0.28 }, // Si6
          { freq: 2349.32, offset: 2.85, dur: 1.25, gain: 0.25 }  // Ré7
        ]);
      } else if (phaseIdx === 1) {
        // Mantém (4s): brilhos espaciais suaves lá no alto
        playCalmStarSparkles(ctx, now, [
          { freq: 1975.53, offset: 0.70, dur: 1.35, gain: 0.19 }, // Si6
          { freq: 1567.98, offset: 2.20, dur: 1.40, gain: 0.18 }  // Sol6
        ]);
      } else {
        // Expira (4s): estrelas cristalinas a descer devagar
        playCalmStarSparkles(ctx, now, [
          { freq: 2349.32, offset: 0.15, dur: 1.20, gain: 0.24 }, // Ré7
          { freq: 1975.53, offset: 1.05, dur: 1.20, gain: 0.26 }, // Si6
          { freq: 1567.98, offset: 1.95, dur: 1.25, gain: 0.24 }, // Sol6
          { freq: 1318.51, offset: 2.85, dur: 1.30, gain: 0.21 }  // Mi6
        ]);
      }
    };

    if (ctx.state === "suspended") {
      ctx.resume().then(startStars).catch(() => {});
    } else {
      startStars();
    }
  }

  function openCalmBreathing() {
    calmCardEl.classList.remove("hidden");
    if (breathInterval) return;

    // Reiniciar animação do balão em sincronia com os 4 segundos de cada fase
    if (breathBalloonEl) {
      breathBalloonEl.style.animation = "none";
      void breathBalloonEl.offsetWidth;
      breathBalloonEl.style.animation = "";
    }

    const phases = [
      { label: "Inspira", time: "(4s)" },
      { label: "Mantém", time: "(4s)" },
      { label: "Expira", time: "(4s)" }
    ];
    currentBreathPhaseIdx = 0;

    function renderPhase(p, phaseIdx) {
      breathCircleEl.innerHTML = `<strong>${p.label}</strong><span>${p.time}</span>`;
      playCalmPhaseMusic(phaseIdx);
    }

    renderPhase(phases[0], 0);

    breathInterval = setInterval(() => {
      currentBreathPhaseIdx = (currentBreathPhaseIdx + 1) % phases.length;
      renderPhase(phases[currentBreathPhaseIdx], currentBreathPhaseIdx);
    }, 4000);
  }

  function closeCalmBreathing() {
    calmCardEl.classList.add("hidden");
    stopCalmMusic();
    if (breathInterval) {
      clearInterval(breathInterval);
      breathInterval = null;
    }
  }

  function setChatMode(newMode, forceSpeak = false) {
    if (chatMode === newMode) {
      if (forceSpeak) {
        speakAssistantFeedback(
          newMode === "intents"
            ? "Já estás no modo Respostas Fixas."
            : "Já estás no modo Conversa Livre com IA."
        );
      }
      return;
    }
    chatMode = newMode;

    const isIntents = chatMode === "intents";
    modeIntentsBtn.classList.toggle("active", isIntents);
    modeIntentsBtn.setAttribute("aria-pressed", String(isIntents));

    modeLlmBtn.classList.toggle("active", !isIntents);
    modeLlmBtn.setAttribute("aria-pressed", String(!isIntents));

    addMessageToUI(
      "bot",
      isIntents
        ? "Escolheste Respostas Fixas: agora respondo de forma rápida, simples e sempre igual."
        : "Escolheste Conversa Livre (IA): agora respondo de forma aberta usando a OpenRouter API.",
      false,
      forceSpeak
    );
  }

  function renderQuickPrompts(profile) {
    if (!quickPromptsEl) return;
    quickPromptsEl.innerHTML = "";

    const profileMissions = data.missions.filter((m) => m.profile === profile);
    profileMissions.forEach((mission) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "quick-chip";
      btn.textContent = mission.title;
      btn.addEventListener("click", () => {
        if (window.OlharAmigoVision && window.OlharAmigoVision.selectMission) {
          window.OlharAmigoVision.selectMission(mission.id);
        }
        const cleanTitle = mission.title.replace(/[\u{1F300}-\u{1FAFF}]/gu, "").trim();
        handleSendMessage(`Como faço a missão ${cleanTitle}?`);
      });
      quickPromptsEl.appendChild(btn);
    });

    const calmBtn = document.createElement("button");
    calmBtn.type = "button";
    calmBtn.className = "quick-chip";
    calmBtn.textContent = "🌿 Preciso de calma";
    calmBtn.addEventListener("click", () =>
      handleSendMessage("Estou nervoso e preciso de calma")
    );
    quickPromptsEl.appendChild(calmBtn);

    const visionBtn = document.createElement("button");
    visionBtn.type = "button";
    visionBtn.className = "quick-chip";
    visionBtn.textContent = "👁️ O que vê a câmara?";
    visionBtn.addEventListener("click", () => {
      if (window.OlharAmigoVision) {
        window.OlharAmigoVision.describeSceneWithAI();
      }
    });
    quickPromptsEl.appendChild(visionBtn);
  }

  function setProfile(profile, forceSpeak = false) {
    currentProfile = profile;
    updateProfileCard(profile);
    renderQuickPrompts(profile);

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
        : "Perfil mudado para Jovem Adulto. Estou pronto para ajudar na tua rotina e autonomia.",
      false,
      forceSpeak
    );
  }

  function startWelcomeConversation() {
    stopAllSpeech();
    chatMessagesEl.innerHTML = "";
    conversationHistory = [];
    addMessageToUI(
      "bot",
      "Olá! Sou o Olhar Amigo.\nNo topo do chat podes escolher entre 'Respostas Fixas' ou 'Conversa Livre (IA)'.\nÀ esquerda podes ativar a câmara ou carregar uma imagem para completar missões visuais!"
    );
  }

  /* ---------- Comandos de Voz & Microfone (Web Speech API - Gratuito) ---------- */
  function speakAssistantFeedback(text, forceSpeak = true) {
    conversationHistory.push({ role: "assistant", content: text });
    addMessageToUI("bot", text, false, forceSpeak);
  }

  function updateCalmMusicButtonState() {
    if (!calmMusicBtn) return;
    calmMusicBtn.classList.toggle("active", calmMusicEnabled);
    calmMusicBtn.setAttribute("aria-pressed", String(calmMusicEnabled));
    calmMusicBtn.textContent = calmMusicEnabled ? "🔊 Música: ON" : "🔇 Música: OFF";
  }

  function setSoundEnabled(enabled) {
    soundEnabled = Boolean(enabled);
    toggleSoundBtn.classList.toggle("active", soundEnabled);
    toggleSoundBtn.setAttribute("aria-pressed", String(soundEnabled));
    toggleSoundBtn.textContent = soundEnabled ? "🔔 Som Suave: ON" : "🔕 Som Suave: OFF";
    if (!soundEnabled) {
      stopCalmMusic();
    }
  }

  function setVoiceEnabled(enabled) {
    voiceEnabled = Boolean(enabled);
    toggleVoiceBtn.classList.toggle("active", voiceEnabled);
    toggleVoiceBtn.setAttribute("aria-pressed", String(voiceEnabled));
    toggleVoiceBtn.textContent = voiceEnabled ? "🗣️ Voz: ON" : "🗣️ Voz: OFF";
    if (!voiceEnabled) {
      stopAllSpeech();
    }
  }

  function normalizeVoiceText(text) {
    return normalizeText(text)
      .replace(/[.,!?;:()"'«»]/g, " ")
      .replace(/\bcameras?\b/g, "camara")
      .replace(/\bfotografias?\b/g, "imagem")
      .replace(/\bfotos?\b/g, "imagem")
      .replace(/\bimagens\b/g, "imagem")
      .replace(/\bi\s+a\b/g, "ia")
      .replace(/\s+/g, " ")
      .trim();
  }

  function hasAnyPhrase(text, phrases) {
    return phrases.some((p) => text.includes(p));
  }

  function openVoiceHelpModal(fromVoice = false) {
    if (voiceHelpModalEl) {
      voiceHelpModalEl.classList.remove("hidden");
    }
    if (fromVoice) {
      speakAssistantFeedback(
        "Abri o guia de comandos de voz! Podes dizer coisas como: liga a câmara, descreve a imagem com IA, o que falta na missão, ou preciso de calma."
      );
    }
  }

  function processVoiceCommand(spokenText) {
    const cleanText = (spokenText || "").trim();
    if (!cleanText) return;
    const norm = normalizeVoiceText(cleanText);

    // 0. Ajuda / Guia de comandos
    if (
      hasAnyPhrase(norm, [
        "o que posso dizer",
        "comandos de voz",
        "ajuda nos comandos",
        "ajuda com comandos",
        "quais sao os comandos",
        "quais os comandos",
        "lista de comandos",
        "mostrar comandos"
      ])
    ) {
      addMessageToUI("user", cleanText);
      openVoiceHelpModal(true);
      return;
    }

    // 1. Parar leitura imediata / silêncio
    if (
      hasAnyPhrase(norm, [
        "parar voz",
        "para a voz",
        "para de falar",
        "parar de falar",
        "silencio",
        "cala te",
        "calado",
        "interrompe a fala"
      ])
    ) {
      addMessageToUI("user", cleanText);
      stopAllSpeech();
      return;
    }

    // 2. Ligar / Desligar Voz Automática e Som Suave
    if (hasAnyPhrase(norm, ["voz automatica", "leitura automatica"]) || (norm.includes("voz") && hasAnyPhrase(norm, ["liga", "ativa", "desliga", "desativa"]))) {
      addMessageToUI("user", cleanText);
      const turnOff = hasAnyPhrase(norm, ["desliga", "desativa", "tira", "off"]);
      setVoiceEnabled(!turnOff);
      if (!turnOff) {
        speakAssistantFeedback("Voz automática ligada! Agora vou ler todas as respostas em voz alta.");
      }
      return;
    }

    if (norm.includes("som") && !norm.includes("missao")) {
      if (hasAnyPhrase(norm, ["desliga", "desativa", "tira", "sem som", "para o som"])) {
        addMessageToUI("user", cleanText);
        setSoundEnabled(false);
        speakAssistantFeedback("Som suave desligado.");
        return;
      }
      if (hasAnyPhrase(norm, ["liga", "ativa", "poe", "com som"])) {
        addMessageToUI("user", cleanText);
        setSoundEnabled(true);
        speakAssistantFeedback("Som suave ligado!");
        return;
      }
    }

    // 3. Limpar conversa / chat
    if (
      hasAnyPhrase(norm, ["conversa", "chat", "mensagens"]) &&
      hasAnyPhrase(norm, ["limpa", "apaga", "nova", "novo", "recomeca", "reinicia"])
    ) {
      startWelcomeConversation();
      speakAssistantFeedback("Conversa limpa! Estou pronto para começar de novo.");
      return;
    }

    // 4. Troca de perfil
    if (
      norm.includes("crianca") &&
      hasAnyPhrase(norm, ["modo", "perfil", "muda", "mudar", "passa", "passar", "troca", "trocar", "escolhe"])
    ) {
      addMessageToUI("user", cleanText);
      setProfile("child", true);
      return;
    }
    if (
      (norm.includes("adulto") || norm.includes("jovem")) &&
      hasAnyPhrase(norm, ["modo", "perfil", "muda", "mudar", "passa", "passar", "troca", "trocar", "escolhe"])
    ) {
      addMessageToUI("user", cleanText);
      setProfile("adult", true);
      return;
    }

    // 5. Modo de resposta (Intents vs Conversa Livre IA)
    if (hasAnyPhrase(norm, ["conversa livre", "modo ia", "usar ia", "modo livre", "inteligencia artificial"])) {
      addMessageToUI("user", cleanText);
      setChatMode("llm", true);
      return;
    }
    if (hasAnyPhrase(norm, ["respostas fixas", "modo intents", "modo fixo", "respostas simples"])) {
      addMessageToUI("user", cleanText);
      setChatMode("intents", true);
      return;
    }

    // 6. Controlo de Câmara e Visão (ordem: limpar -> desligar -> ligar -> descrever -> carregar -> confiança)
    if (
      hasAnyPhrase(norm, ["camara", "visao", "imagem", "tudo"]) &&
      !norm.includes("missao") &&
      !norm.includes("conversa") &&
      hasAnyPhrase(norm, ["limpa", "apaga", "reset", "reinicia", "repoe"])
    ) {
      addMessageToUI("user", cleanText);
      if (window.OlharAmigoVision && window.OlharAmigoVision.resetVisionPanel) {
        window.OlharAmigoVision.resetVisionPanel();
      }
      speakAssistantFeedback("Área da câmara e imagem limpa! Podes começar de novo quando quiseres.");
      return;
    }

    if (
      norm.includes("camara") &&
      hasAnyPhrase(norm, ["desliga", "para", "parar", "fecha", "fechar", "desativa"])
    ) {
      addMessageToUI("user", cleanText);
      if (window.OlharAmigoVision && window.OlharAmigoVision.stopWebcam) {
        window.OlharAmigoVision.stopWebcam();
      }
      speakAssistantFeedback("Câmara desligada com sucesso.");
      return;
    }

    if (
      norm.includes("camara") &&
      hasAnyPhrase(norm, ["liga", "ativa", "abre", "abrir", "inicia", "poe", "comeca", "mostra"])
    ) {
      addMessageToUI("user", cleanText);
      if (window.OlharAmigoVision && window.OlharAmigoVision.requestCameraStart) {
        window.OlharAmigoVision.requestCameraStart();
        speakAssistantFeedback("Vou abrir a câmara. Se aparecer o pedido de privacidade, confirma para continuar.");
      } else {
        speakAssistantFeedback("Não consegui aceder ao botão da câmara.");
      }
      return;
    }

    if (
      hasAnyPhrase(norm, [
        "o que ves",
        "o que estas a ver",
        "o que ve a camara",
        "o que esta na imagem",
        "o que aparece na imagem",
        "descrever com ia",
        "descreve com ia"
      ]) ||
      (hasAnyPhrase(norm, ["descreve", "descrever", "analisa", "analisar", "explica", "explicar", "le "]) &&
        hasAnyPhrase(norm, ["imagem", "cena", "camara", "ecra", "isto"]))
    ) {
      addMessageToUI("user", cleanText);
      if (window.OlharAmigoVision && window.OlharAmigoVision.describeSceneWithAI) {
        speakNextVisionReply = true;
        window.OlharAmigoVision.describeSceneWithAI();
      } else {
        speakAssistantFeedback("A função de descrever a imagem não está disponível.");
      }
      return;
    }

    if (
      norm.includes("imagem") &&
      hasAnyPhrase(norm, ["carrega", "envia", "escolhe", "abre", "seleciona"])
    ) {
      addMessageToUI("user", cleanText);
      if (window.OlharAmigoVision && window.OlharAmigoVision.openImagePicker) {
        window.OlharAmigoVision.openImagePicker();
      }
      speakAssistantFeedback(
        "Tentei abrir a janela para escolheres uma imagem. Se o navegador não a abrir sozinho, carrega no botão Carregar Imagem."
      );
      return;
    }

    if (hasAnyPhrase(norm, ["confianca", "filtro"])) {
      addMessageToUI("user", cleanText);
      const pctMatch = norm.match(/\b(50|55|60|65|70|75|80|85|90)\b/);
      let newVal = null;
      if (window.OlharAmigoVision) {
        if (pctMatch && window.OlharAmigoVision.setConfidencePercent) {
          newVal = window.OlharAmigoVision.setConfidencePercent(Number(pctMatch[1]));
        } else if (hasAnyPhrase(norm, ["maxima", "maximo"]) && window.OlharAmigoVision.setConfidencePercent) {
          newVal = window.OlharAmigoVision.setConfidencePercent(90);
        } else if (hasAnyPhrase(norm, ["minima", "minimo"]) && window.OlharAmigoVision.setConfidencePercent) {
          newVal = window.OlharAmigoVision.setConfidencePercent(50);
        } else if (hasAnyPhrase(norm, ["aumenta", "sobe", "mais", "alta", "alto"]) && window.OlharAmigoVision.adjustConfidencePercent) {
          newVal = window.OlharAmigoVision.adjustConfidencePercent(10);
        } else if (hasAnyPhrase(norm, ["diminui", "baixa", "desce", "menos"]) && window.OlharAmigoVision.adjustConfidencePercent) {
          newVal = window.OlharAmigoVision.adjustConfidencePercent(-10);
        }
      }
      if (newVal !== null) {
        speakAssistantFeedback(`Filtro de confiança ajustado para ${newVal} por cento.`);
      } else {
        speakAssistantFeedback("Podes dizer confiança a 70 por cento, aumenta a confiança ou diminui a confiança.");
      }
      return;
    }

    // 7. Pausa Sensorial / Balão & Música
    if (
      hasAnyPhrase(norm, ["calma", "balao", "pausa", "respiracao"]) &&
      hasAnyPhrase(norm, ["fecha", "sair", "sai", "tira", "termina", "acaba", "desliga"])
    ) {
      addMessageToUI("user", cleanText);
      closeCalmBreathing();
      speakAssistantFeedback("Fechei a pausa calma. Quando precisares de respirar outra vez, é só chamar!");
      return;
    }

    if (
      hasAnyPhrase(norm, [
        "preciso de calma",
        "abrir balao",
        "abre o balao",
        "pausa calma",
        "pausa sensorial",
        "respirar",
        "estou nervos",
        "estou agitad",
        "sobrecarreg"
      ])
    ) {
      addMessageToUI("user", cleanText);
      openCalmBreathing();
      speakAssistantFeedback("Abri o balão da calma. Vamos respirar devagar juntos.");
      return;
    }

    if (norm.includes("musica")) {
      if (hasAnyPhrase(norm, ["desliga", "para", "tira", "desativa", "sem musica"])) {
        addMessageToUI("user", cleanText);
        calmMusicEnabled = false;
        updateCalmMusicButtonState();
        stopCalmMusic();
        speakAssistantFeedback("Música da calma desligada.");
        return;
      }
      if (hasAnyPhrase(norm, ["liga", "toca", "ativa", "poe", "com musica"])) {
        addMessageToUI("user", cleanText);
        calmMusicEnabled = true;
        updateCalmMusicButtonState();
        if (calmCardEl && !calmCardEl.classList.contains("hidden")) {
          playCalmPhaseMusic(currentBreathPhaseIdx);
        }
        speakAssistantFeedback("Música suave ligada.");
        return;
      }
    }

    // 8. Missões: consultar progresso, reiniciar ou selecionar
    if (
      hasAnyPhrase(norm, [
        "o que falta na missao",
        "que objetos faltam",
        "quantos passos faltam",
        "o que falta encontrar",
        "como vai a missao",
        "progresso da missao"
      ]) ||
      (norm.includes("falta") && (norm.includes("missao") || norm.includes("objeto") || norm.includes("passo")))
    ) {
      addMessageToUI("user", cleanText);
      const status = window.OlharAmigoVision && window.OlharAmigoVision.getMissionStatus
        ? window.OlharAmigoVision.getMissionStatus()
        : null;
      if (!status) {
        speakAssistantFeedback("Não consegui verificar o estado da missão atual.");
      } else if (status.missingItems.length === 0) {
        speakAssistantFeedback(`Parabéns! Já completaste todos os ${status.total} passos da missão ${status.title}!`);
      } else {
        speakAssistantFeedback(
          `Na missão ${status.title} já tens ${status.completedCount} de ${status.total} passos. Ainda falta encontrar: ${status.missingItems.join(", ")}.`
        );
      }
      return;
    }

    if (
      hasAnyPhrase(norm, ["missao", "passos", "lista", "checklist"]) &&
      hasAnyPhrase(norm, ["reinicia", "recomeca", "limpa", "reset", "zera"])
    ) {
      addMessageToUI("user", cleanText);
      const title = window.OlharAmigoVision && window.OlharAmigoVision.resetMissionProgress
        ? window.OlharAmigoVision.resetMissionProgress()
        : "";
      speakAssistantFeedback(
        title
          ? `Missão ${title} reiniciada! Podes recomeçar com calma.`
          : "Missão reiniciada com sucesso."
      );
      return;
    }

    // 9. Definições e Sair (com confirmação de segurança)
    if (
      hasAnyPhrase(norm, ["definicoes", "configuracoes", "modelos", "chave api"]) &&
      hasAnyPhrase(norm, ["abre", "abrir", "mostra", "ver", "muda", "mudar"])
    ) {
      addMessageToUI("user", cleanText);
      populateModelOptions();
      apiKeyInputEl.value = localStorage.getItem(STORAGE_KEY_API) || "";
      settingsModalEl.classList.remove("hidden");
      speakAssistantFeedback("Abri as definições de API e modelos gratuitos.");
      return;
    }

    if (
      hasAnyPhrase(norm, [
        "quero sair",
        "sair do programa",
        "sair da aplicacao",
        "sair do olhar amigo",
        "fechar programa",
        "fechar aplicacao",
        "encerrar programa"
      ])
    ) {
      addMessageToUI("user", cleanText);
      if (exitModalEl) {
        exitModalEl.classList.remove("hidden");
      }
      speakAssistantFeedback("Abri a janela para sair. Se quiseres mesmo fechar o Olhar Amigo, carrega em Sim, Sair Agora.");
      return;
    }

    // 10. Seleção direta de Missões por voz
    let matchedMission = null;
    if (norm.includes("rotina da manha") || norm.includes("rotina manha")) {
      matchedMission = { profile: "child", id: "rotina_manha" };
    } else if (norm.includes("mochila")) {
      matchedMission = { profile: "child", id: "mochila" };
    } else if (norm.includes("area de trabalho") || norm.includes("mesa de trabalho") || norm.includes("secretaria")) {
      matchedMission = { profile: "adult", id: "area_trabalho" };
    } else if (norm.includes("mala de trabalho") || norm.includes("mala trabalho") || norm.includes("pasta de trabalho")) {
      matchedMission = { profile: "adult", id: "mala_trabalho" };
    } else if (norm.includes("lanche") || norm.includes("sair de casa")) {
      const targetProfile = norm.includes("adulto")
        ? "adult"
        : norm.includes("crianca")
        ? "child"
        : currentProfile;
      matchedMission = {
        profile: targetProfile,
        id: targetProfile === "adult" ? "lanche_sair" : "lanche_sair_crianca"
      };
    }

    if (matchedMission) {
      if (currentProfile !== matchedMission.profile) {
        setProfile(matchedMission.profile, false);
      }
      if (window.OlharAmigoVision && window.OlharAmigoVision.selectMission) {
        window.OlharAmigoVision.selectMission(matchedMission.id);
      }
    }

    // 11. Qualquer outro pedido vai para o chatbot e responde em voz alta
    handleSendMessage(cleanText, { forceSpeak: true });
  }

  function updateMicUI(listening, statusMessage = "") {
    isListening = listening;
    if (micBtn) {
      micBtn.classList.toggle("listening", listening);
      micBtn.setAttribute("aria-pressed", String(listening));
    }
    if (micBtnLabel) {
      micBtnLabel.textContent = listening ? "Ouvir..." : "Falar";
    }
    if (voiceStatusBarEl) {
      voiceStatusBarEl.classList.toggle("hidden", !listening);
    }
    if (voiceStatusTextEl && statusMessage) {
      voiceStatusTextEl.textContent = statusMessage;
    }
    if (listening) {
      setVoiceWaveState("listening");
    } else if (!("speechSynthesis" in window && window.speechSynthesis.speaking)) {
      setVoiceWaveState("idle");
    }
  }

  function stopVoiceRecognition(shouldSend = false) {
    clearTimeout(voiceSilenceTimer);
    voiceSilenceTimer = null;

    const textToSend = voiceLatestText.trim();
    voiceFinalText = "";
    voiceLatestText = "";
    updateMicUI(false);

    if (recognition) {
      const activeRec = recognition;
      recognition = null;
      activeRec.onresult = null;
      activeRec.onerror = null;
      activeRec.onend = null;
      try {
        activeRec.stop();
      } catch {
        // Ignora se já tiver terminado
      }
    }

    chatInputEl.value = "";

    if (shouldSend && textToSend) {
      processVoiceCommand(textToSend);
    }
  }

  function startVoiceRecognition() {
    const SpeechRecognitionAPI =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognitionAPI) {
      addMessageToUI(
        "bot",
        "O microfone por voz não está disponível neste navegador. Para falar comigo, abre o Olhar Amigo no Google Chrome ou Microsoft Edge.",
        true
      );
      return;
    }

    if (isListening) {
      stopVoiceRecognition(Boolean(voiceLatestText.trim()));
      return;
    }

    // Pausa qualquer leitura do bot antes de começar a ouvir o utilizador
    stopAllSpeech();

    voiceFinalText = "";
    voiceLatestText = "";

    const rec = new SpeechRecognitionAPI();
    rec.lang = "pt-PT";
    rec.continuous = true;
    rec.interimResults = true;
    recognition = rec;

    updateMicUI(
      true,
      "A ouvir... Podes falar agora (envia após 1,5s de silêncio)."
    );

    rec.onresult = (event) => {
      let interimTranscript = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        const transcript = (result[0] && result[0].transcript) || "";
        if (result.isFinal) {
          voiceFinalText += `${transcript} `;
        } else {
          interimTranscript += transcript;
        }
      }

      voiceLatestText = `${voiceFinalText}${interimTranscript}`.trim();
      chatInputEl.value = voiceLatestText;

      if (voiceLatestText) {
        updateMicUI(
          true,
          `Ouvi: "${voiceLatestText}" (envia em 1,5s de silêncio...)`
        );
        clearTimeout(voiceSilenceTimer);
        voiceSilenceTimer = setTimeout(() => {
          stopVoiceRecognition(true);
        }, VOICE_SILENCE_MS);
      }
    };

    rec.onerror = (event) => {
      const code = event && event.error;
      if (code === "aborted") {
        return;
      }

      stopVoiceRecognition(false);

      if (code === "not-allowed" || code === "service-not-allowed") {
        addMessageToUI(
          "bot",
          "Preciso de permissão para usar o microfone. Verifica o ícone do cadeado/microfone junto ao endereço do navegador.",
          true
        );
      } else if (code === "no-speech") {
        addMessageToUI(
          "bot",
          "Não ouvi nenhuma palavra desta vez. Carrega em Falar quando estiveres pronto!"
        );
      } else if (code === "audio-capture") {
        addMessageToUI(
          "bot",
          "Não encontrei nenhum microfone ligado neste dispositivo.",
          true
        );
      } else {
        addMessageToUI(
          "bot",
          `Ocorreu um problema no microfone (${code || "erro desconhecido"}). Tenta novamente.`,
          true
        );
      }
    };

    rec.onend = () => {
      if (isListening) {
        stopVoiceRecognition(Boolean(voiceLatestText.trim()));
      }
    };

    try {
      rec.start();
    } catch (err) {
      console.error("Erro ao iniciar microfone:", err);
      stopVoiceRecognition(false);
      addMessageToUI(
        "bot",
        "Não foi possível iniciar o microfone neste momento. Tenta novamente.",
        true
      );
    }
  }

  /* ---------- Event Listeners (Tutorial S4 Passo 3) ---------- */
  if (micBtn) {
    micBtn.addEventListener("click", startVoiceRecognition);
  }

  if (voiceCancelBtn) {
    voiceCancelBtn.addEventListener("click", () => stopVoiceRecognition(false));
  }
  sendBtn.addEventListener("click", () => handleSendMessage());

  chatInputEl.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleSendMessage();
    }
  });

  modeIntentsBtn.addEventListener("click", () => setChatMode("intents"));
  modeLlmBtn.addEventListener("click", () => setChatMode("llm"));
  clearChatBtn.addEventListener("click", startWelcomeConversation);

  profileChildBtn.addEventListener("click", () => setProfile("child"));
  profileAdultBtn.addEventListener("click", () => setProfile("adult"));

  openCalmBtn.addEventListener("click", openCalmBreathing);
  closeCalmBtn.addEventListener("click", closeCalmBreathing);

  if (calmMusicBtn) {
    calmMusicBtn.addEventListener("click", () => {
      calmMusicEnabled = !calmMusicEnabled;
      calmMusicBtn.classList.toggle("active", calmMusicEnabled);
      calmMusicBtn.setAttribute("aria-pressed", String(calmMusicEnabled));
      calmMusicBtn.textContent = calmMusicEnabled ? "🔊 Música: ON" : "🔇 Música: OFF";
      if (!calmMusicEnabled) {
        stopCalmMusic();
      } else {
        playCalmPhaseMusic(currentBreathPhaseIdx);
      }
    });
  }

  toggleSoundBtn.addEventListener("click", () => {
    setSoundEnabled(!soundEnabled);
  });

  toggleVoiceBtn.addEventListener("click", () => {
    setVoiceEnabled(!voiceEnabled);
  });

  if (voiceHelpBtn && voiceHelpModalEl) {
    voiceHelpBtn.addEventListener("click", () => openVoiceHelpModal(false));
  }

  if (voiceHelpCloseBtn && voiceHelpModalEl) {
    voiceHelpCloseBtn.addEventListener("click", () => {
      voiceHelpModalEl.classList.add("hidden");
    });
  }

  if (voiceHelpModalEl) {
    voiceHelpModalEl.addEventListener("click", (e) => {
      if (e.target === voiceHelpModalEl) {
        voiceHelpModalEl.classList.add("hidden");
      }
    });
  }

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

  // Botão Sair do Programa (limpa câmara/voz, encerra server.ps1 e mostra despedida)
  if (exitAppBtn) {
    exitAppBtn.addEventListener("click", () => {
      exitModalEl.classList.remove("hidden");
    });
  }

  if (exitCancelBtn) {
    exitCancelBtn.addEventListener("click", () => {
      exitModalEl.classList.add("hidden");
    });
  }

  if (exitConfirmBtn) {
    exitConfirmBtn.addEventListener("click", async () => {
      stopVoiceRecognition(false);
      stopAllSpeech();
      closeCalmBreathing();

      if (window.OlharAmigoVision && window.OlharAmigoVision.resetVisionPanel) {
        window.OlharAmigoVision.resetVisionPanel();
      }

      exitModalEl.classList.add("hidden");
      goodbyeScreenEl.classList.remove("hidden");

      try {
        await fetch("/__shutdown", { method: "POST" });
      } catch {
        // Ignora caso não esteja a correr no server.ps1
      }

      window.close();
    });
  }

  // Ponte global para vision.js
  window.OlharAmigoBridge = {
    getProfile: () => currentProfile,
    getApiKey,
    getSelectedModel,
    isSoundEnabled: () => soundEnabled,
    postVisionMessageToChat(text, isError = false) {
      const forceSpeak = speakNextVisionReply;
      speakNextVisionReply = false;
      if (!isError) {
        conversationHistory.push({ role: "assistant", content: text });
      }
      addMessageToUI("bot", text, isError, forceSpeak);
    }
  };

  // Inicialização
  updateProfileCard(currentProfile);
  renderQuickPrompts(currentProfile);
  populateModelOptions();
  startWelcomeConversation();
})();
