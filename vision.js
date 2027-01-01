/**
 * Módulo de Visão Computacional — Olhar Amigo
 * Tutorial S5: Câmara (getUserMedia), TensorFlow.js + COCO-SSD,
 * Loop em tempo real (requestAnimationFrame), Carregar Imagem,
 * Filtro >50%, Cores por categoria, Som suave, Consentimento RGPD
 * e Descrição de Cena via OpenRouter (Visão).
 */
(function () {
  const data = window.OLHAR_AMIGO_DATA;

  // Elementos DOM
  const stageEl = document.getElementById("vision-stage");
  const videoEl = document.getElementById("webcam");
  const imgEl = document.getElementById("uploaded-image");
  const canvasEl = document.getElementById("detection-canvas");
  const ctx = canvasEl.getContext("2d");
  const placeholderEl = document.getElementById("vision-placeholder");
  const modelStatusEl = document.getElementById("model-status");
  const visionPanelIconEl = document.getElementById("vision-panel-icon");

  const startCamBtn = document.getElementById("start-cam-btn");
  const stopCamBtn = document.getElementById("stop-cam-btn");
  const imageUploadInput = document.getElementById("image-upload");
  const describeSceneBtn = document.getElementById("describe-scene-btn");
  const resetVisionBtn = document.getElementById("reset-vision-btn");

  const confidenceSlider = document.getElementById("confidence-slider");
  const confidenceValueEl = document.getElementById("confidence-value");
  const detectedThresholdLabelEl = document.getElementById("detected-threshold-label");
  const detectedTagsEl = document.getElementById("detected-tags");

  const sceneCardEl = document.getElementById("scene-description-card");
  const sceneTextEl = document.getElementById("scene-description-text");
  const sceneTimeEl = document.getElementById("scene-timestamp");

  const missionSelectEl = document.getElementById("mission-select");
  const missionDescEl = document.getElementById("mission-description");
  const missionChecklistEl = document.getElementById("mission-checklist");
  const missionCompleteEl = document.getElementById("mission-complete-banner");
  const missionProgressPillEl = document.getElementById("mission-progress-pill");
  const missionProgressBarEl = document.getElementById("mission-progress-bar");
  const resetMissionBtn = document.getElementById("reset-mission-btn");

  // Modal RGPD
  const rgpdModalEl = document.getElementById("rgpd-modal");
  const rgpdAcceptBtn = document.getElementById("rgpd-accept-btn");
  const rgpdCancelBtn = document.getElementById("rgpd-cancel-btn");

  // Modal de Recompensa Gigante (Modo Criança & Modo Jovem Adulto)
  const childRewardModalEl = document.getElementById("child-reward-modal");
  const rewardCardEl = document.getElementById("reward-card");
  const rewardMascotChildEl = document.getElementById("reward-mascot-child");
  const rewardMascotAdultEl = document.getElementById("reward-mascot-adult");
  const childRewardMissionEl = document.getElementById("child-reward-mission-name");
  const childRewardTimerBarEl = document.getElementById("child-reward-timer-bar");
  const childRewardCloseBtn = document.getElementById("child-reward-close-btn");
  let rewardAutoCloseTimer = null;

  // Estado interno
  let cocoModel = null;
  let mediaStream = null;
  let animationFrameId = null;
  let isCameraActive = false;
  let hasUploadedImage = false;
  let hasRgpdConsent = false;
  let minConfidence = 0.5;
  let lastDetections = [];
  let isDetectingFrame = false;
  let lastDetectTimestamp = 0;
  let lastLightCheckTimestamp = 0;
  let isLowLight = false;
  const stabilizedCache = new Map(); // class -> { pred, seenAt }
  const DETECT_INTERVAL_MS = 110;
  const STABILIZE_HOLD_MS = 550;

  let activeMissionId = data.missions[0].id;
  let missionProgress = {};
  let audioCtx = null;
  let visionCompressor = null;
  let rewardMasterGain = null;
  let rewardScheduledNodes = [];
  let rewardSpeechTimer = null;
  let rewardSpeechUtterance = null;

  /* ---------- Utilitários de Tradução e Cores ---------- */
  function translateCocoClass(className) {
    const entry = data.cocoTranslations[className];
    return entry ? entry.label : className;
  }

  function getCategoryColor(className) {
    const entry = data.cocoTranslations[className];
    const category = entry ? entry.category : "outro";
    return data.categoryColors[category] || data.categoryColors.outro;
  }

  /* ---------- Efeito Sonoro Suave e Música de Festa (Web Audio API) ---------- */
  function ensureVisionAudioCtx() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    if (!audioCtx) {
      audioCtx = new AudioContextClass();
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    if (!visionCompressor) {
      visionCompressor = audioCtx.createDynamicsCompressor();
      visionCompressor.threshold.setValueAtTime(-4, audioCtx.currentTime);
      visionCompressor.knee.setValueAtTime(10, audioCtx.currentTime);
      visionCompressor.ratio.setValueAtTime(6, audioCtx.currentTime);
      visionCompressor.attack.setValueAtTime(0.005, audioCtx.currentTime);
      visionCompressor.release.setValueAtTime(0.18, audioCtx.currentTime);
      visionCompressor.connect(audioCtx.destination);
    }
    return audioCtx;
  }

  document.addEventListener("pointerdown", ensureVisionAudioCtx, { passive: true });

  function stopChildCelebrationMusic() {
    if (rewardSpeechTimer) {
      clearTimeout(rewardSpeechTimer);
      rewardSpeechTimer = null;
    }
    if (rewardSpeechUtterance && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignora
      }
      rewardSpeechUtterance = null;
    }
    if (audioCtx && rewardMasterGain) {
      const now = audioCtx.currentTime;
      rewardMasterGain.gain.cancelScheduledValues(now);
      rewardMasterGain.gain.setValueAtTime(rewardMasterGain.gain.value, now);
      rewardMasterGain.gain.linearRampToValueAtTime(0.0001, now + 0.15);
    }
    const nodes = rewardScheduledNodes.slice();
    rewardScheduledNodes = [];
    setTimeout(() => {
      nodes.forEach((osc) => {
        try {
          osc.stop();
          osc.disconnect();
        } catch {
          // Já parado
        }
      });
    }, 180);
  }

  function speakChildCelebrationPraise() {
    if (!window.OlharAmigoBridge || !window.OlharAmigoBridge.isSoundEnabled()) {
      return;
    }
    if (!("speechSynthesis" in window)) return;

    rewardSpeechTimer = setTimeout(() => {
      rewardSpeechTimer = null;
      if (childRewardModalEl && childRewardModalEl.classList.contains("hidden")) {
        return;
      }
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance("Parabéns! Conseguiste!");
        utter.lang = "pt-PT";
        utter.rate = 0.96;
        utter.pitch = 1.08;
        utter.volume = 1;

        const voices = window.speechSynthesis.getVoices();
        const ptVoice =
          voices.find((v) => v.lang.toLowerCase() === "pt-pt") ||
          voices.find((v) => v.lang.toLowerCase().startsWith("pt"));
        if (ptVoice) {
          utter.voice = ptVoice;
        }

        rewardSpeechUtterance = utter;
        utter.onend = () => {
          if (rewardSpeechUtterance === utter) rewardSpeechUtterance = null;
        };
        utter.onerror = () => {
          if (rewardSpeechUtterance === utter) rewardSpeechUtterance = null;
        };
        window.speechSynthesis.speak(utter);
      } catch (err) {
        console.warn("Não foi possível reproduzir a voz de parabéns:", err);
      }
    }, 180);
  }

  function playChildCelebrationMusic() {
    if (!window.OlharAmigoBridge || !window.OlharAmigoBridge.isSoundEnabled()) {
      return;
    }
    try {
      const ctxAudio = ensureVisionAudioCtx();
      if (!ctxAudio) return;

      stopChildCelebrationMusic();

      const startSequence = () => {
        if (childRewardModalEl && childRewardModalEl.classList.contains("hidden")) {
          return;
        }
        if (!rewardMasterGain) {
          rewardMasterGain = ctxAudio.createGain();
          rewardMasterGain.connect(visionCompressor || ctxAudio.destination);
        }

        const now = ctxAudio.currentTime;
        rewardMasterGain.gain.cancelScheduledValues(now);
        // Mantém a música bem audível (~95%) enquanto diz "Parabéns! Conseguiste!" e sobe depois para 145%
        rewardMasterGain.gain.setValueAtTime(0.95, now);
        rewardMasterGain.gain.setValueAtTime(0.95, now + 1.85);
        rewardMasterGain.gain.linearRampToValueAtTime(1.45, now + 2.35);

        // Melodia alegre de celebração (~3,6s, tom de Dó maior tipo caixa de música/xilofone)
        const melody = [
          { f: 523.25, t: 0.0, d: 0.24, g: 0.52, type: "triangle" },  // Dó5
          { f: 659.25, t: 0.18, d: 0.24, g: 0.52, type: "triangle" }, // Mi5
          { f: 783.99, t: 0.36, d: 0.28, g: 0.55, type: "triangle" }, // Sol5
          { f: 1046.5, t: 0.56, d: 0.55, g: 0.60, type: "triangle" }, // Dó6
          { f: 783.99, t: 1.05, d: 0.26, g: 0.50, type: "triangle" }, // Sol5
          { f: 880.0, t: 1.28, d: 0.26, g: 0.52, type: "triangle" },  // Lá5
          { f: 987.77, t: 1.52, d: 0.28, g: 0.54, type: "triangle" }, // Si5
          { f: 1046.5, t: 1.78, d: 0.85, g: 0.62, type: "triangle" }, // Dó6
          { f: 783.99, t: 2.48, d: 0.26, g: 0.50, type: "triangle" }, // Sol5
          { f: 1046.5, t: 2.74, d: 1.05, g: 0.60, type: "triangle" }, // Dó6 final
          // Base harmónica quente e audível
          { f: 261.63, t: 0.0, d: 1.5, g: 0.34, type: "sine" },       // Dó4
          { f: 392.0, t: 1.5, d: 1.1, g: 0.34, type: "sine" },        // Sol4
          { f: 523.25, t: 2.6, d: 1.2, g: 0.38, type: "sine" }        // Dó5
        ];

        melody.forEach((n) => {
          const osc = ctxAudio.createOscillator();
          const gain = ctxAudio.createGain();
          const startAt = now + n.t;
          osc.type = n.type;
          osc.frequency.setValueAtTime(n.f, startAt);

          gain.gain.setValueAtTime(0.0001, startAt);
          gain.gain.linearRampToValueAtTime(n.g, startAt + 0.035);
          gain.gain.exponentialRampToValueAtTime(0.0001, startAt + n.d);

          osc.connect(gain);
          gain.connect(rewardMasterGain);
          osc.start(startAt);
          osc.stop(startAt + n.d + 0.05);
          rewardScheduledNodes.push(osc);
        });
      };

      if (ctxAudio.state === "suspended") {
        ctxAudio.resume().then(startSequence).catch(() => {});
      } else {
        startSequence();
      }
    } catch (err) {
      console.warn("Não foi possível reproduzir a música de festa:", err);
    }
  }

  function playGentleChime(isMissionComplete = false) {
    if (!window.OlharAmigoBridge || !window.OlharAmigoBridge.isSoundEnabled()) {
      return;
    }
    try {
      const ctxAudio = ensureVisionAudioCtx();
      if (!ctxAudio) return;

      const triggerChime = () => {
        const now = ctxAudio.currentTime;
        // Arpejo calmo de harpa (~1.5s por objeto, ~1.9s ao completar a missão)
        const notes = isMissionComplete
          ? [392.0, 493.88, 587.33, 783.99] // Sol4 -> Si4 -> Ré5 -> Sol5
          : [392.0, 493.88, 587.33];        // Sol4 -> Si4 -> Ré5

        notes.forEach((freq, idx) => {
          const startTime = now + idx * 0.22;
          const duration = idx === notes.length - 1 ? 1.15 : 0.95;

          const osc = ctxAudio.createOscillator();
          const gain = ctxAudio.createGain();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(freq, startTime);

          gain.gain.setValueAtTime(0.0001, startTime);
          gain.gain.linearRampToValueAtTime(0.62, startTime + 0.05);
          gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

          osc.connect(gain);
          gain.connect(visionCompressor || ctxAudio.destination);
          osc.start(startTime);
          osc.stop(startTime + duration + 0.05);
        });
      };

      if (ctxAudio.state === "suspended") {
        ctxAudio.resume().then(triggerChime).catch(() => {});
      } else {
        triggerChime();
      }
    } catch (err) {
      console.warn("Não foi possível reproduzir o som suave:", err);
    }
  }

  /* ---------- Carregamento do Modelo COCO-SSD Alta Precisão (Passo 2) ---------- */
  async function loadCocoModel() {
    try {
      modelStatusEl.textContent = "A carregar COCO-SSD (alta precisão)...";
      modelStatusEl.className = "status-badge loading";
      try {
        cocoModel = await cocoSsd.load({ base: "mobilenet_v2" });
      } catch (primaryErr) {
        console.warn("Fallback para modelo lite do COCO-SSD:", primaryErr);
        cocoModel = await cocoSsd.load();
      }
      modelStatusEl.textContent = "Modelo de Visão Pronto";
      modelStatusEl.className = "status-badge ready";
    } catch (err) {
      console.error("Erro ao carregar COCO-SSD:", err);
      modelStatusEl.textContent = "Erro ao carregar modelo (verifica a internet)";
      modelStatusEl.className = "status-badge error";
    }
  }

  /* ---------- Gestão das Missões Visuais ---------- */
  function populateMissions(profile = "child") {
    const filteredMissions = data.missions.filter((m) => m.profile === profile);
    missionSelectEl.innerHTML = "";

    filteredMissions.forEach((mission) => {
      const opt = document.createElement("option");
      opt.value = mission.id;
      opt.textContent = mission.title;
      missionSelectEl.appendChild(opt);
    });

    if (filteredMissions.length > 0) {
      selectMission(filteredMissions[0].id);
    }
  }

  function hideChildMissionReward() {
    if (rewardAutoCloseTimer) {
      clearTimeout(rewardAutoCloseTimer);
      rewardAutoCloseTimer = null;
    }
    stopChildCelebrationMusic();
    if (childRewardModalEl) {
      childRewardModalEl.classList.add("hidden");
    }
  }

  function showChildMissionReward(missionTitle, missionProfile = null) {
    const profile =
      missionProfile ||
      (window.OlharAmigoBridge && window.OlharAmigoBridge.getProfile
        ? window.OlharAmigoBridge.getProfile()
        : "child");
    if (!childRewardModalEl) {
      return;
    }

    const isAdult = profile === "adult";
    if (rewardCardEl) {
      rewardCardEl.classList.toggle("adult-theme", isAdult);
    }
    if (rewardMascotChildEl) {
      rewardMascotChildEl.classList.toggle("hidden", isAdult);
    }
    if (rewardMascotAdultEl) {
      rewardMascotAdultEl.classList.toggle("hidden", !isAdult);
    }

    if (childRewardMissionEl) {
      const cleanTitle = (missionTitle || "").replace(/[\u{1F300}-\u{1FAFF}]/gu, "").trim();
      childRewardMissionEl.textContent = cleanTitle
        ? `Completaste a missão: ${cleanTitle}!`
        : "Completaste toda a missão!";
    }

    if (childRewardTimerBarEl) {
      childRewardTimerBarEl.style.animation = "none";
      void childRewardTimerBarEl.offsetWidth;
      childRewardTimerBarEl.style.animation = "";
    }

    childRewardModalEl.classList.remove("hidden");
    playChildCelebrationMusic();
    speakChildCelebrationPraise();

    if (rewardAutoCloseTimer) {
      clearTimeout(rewardAutoCloseTimer);
    }
    rewardAutoCloseTimer = setTimeout(() => {
      hideChildMissionReward();
    }, 4000);
  }

  function selectMission(missionId) {
    hideChildMissionReward();
    activeMissionId = missionId;
    missionSelectEl.value = missionId;
    missionProgress = {};
    renderMission();
  }

  function selectMissionForProfile(profile) {
    populateMissions(profile);
  }

  function getMissionItemIcon(itemId) {
    const icons = {
      toothbrush: `
        <svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs><linearGradient id="picto-bg-toothbrush" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#FFE1E4"/><stop offset="50%" stop-color="#FFF4CC"/><stop offset="100%" stop-color="#D7F5EE"/></linearGradient></defs>
          <rect width="36" height="36" rx="9" fill="url(#picto-bg-toothbrush)" stroke="#CFE3DD"/>
          <g class="picto-sway">
            <rect x="6" y="21" width="24" height="4.2" rx="2" transform="rotate(-18 6 21)" fill="#FF6B6B" stroke="#24313D" stroke-width="0.9"/>
            <rect x="21" y="12.5" width="7.5" height="4.5" rx="1" transform="rotate(-18 21 12.5)" fill="#FFFFFF" stroke="#24313D" stroke-width="0.8"/>
            <path d="M21.5 13C23 11 26.5 10.5 27.5 12" stroke="#20C997" stroke-width="2.4" stroke-linecap="round"/>
          </g>
          <circle class="picto-bubble" cx="19" cy="9.5" r="1.8" fill="#38BDF8"/>
          <circle class="picto-bubble delay" cx="25" cy="7.5" r="1.4" fill="#A78BFA"/>
        </svg>`,
      cup: `
        <svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs><linearGradient id="picto-bg-cup" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#DCF2FF"/><stop offset="50%" stop-color="#E7FAEE"/><stop offset="100%" stop-color="#F5E8FF"/></linearGradient></defs>
          <rect width="36" height="36" rx="9" fill="url(#picto-bg-cup)" stroke="#CFE0EC"/>
          <path d="M10.5 9H25.5L23.5 28H12.5L10.5 9Z" fill="#FFFFFF" stroke="#2563EB" stroke-width="1.8" stroke-linejoin="round"/>
          <path class="picto-wave" d="M11.8 18C14 16.8 16.5 19.2 18.5 18C20.5 16.8 22.8 18.8 24.2 18L23 26.8H13L11.8 18Z" fill="#38BDF8"/>
        </svg>`,
      bottle: `
        <svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs><linearGradient id="picto-bg-bottle" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#DCFCE7"/><stop offset="50%" stop-color="#E0F2FE"/><stop offset="100%" stop-color="#FEF3C7"/></linearGradient></defs>
          <rect width="36" height="36" rx="9" fill="url(#picto-bg-bottle)" stroke="#CCE5DF"/>
          <rect x="15" y="6" width="6" height="3.4" rx="1" fill="#F59E0B" stroke="#24313D" stroke-width="0.7"/>
          <path d="M14 10.5H22L23.5 14V28C23.5 29.1 22.6 30 21.5 30H14.5C13.4 30 12.5 29.1 12.5 28V14L14 10.5Z" fill="#FFFFFF" stroke="#0284C7" stroke-width="1.7"/>
          <path class="picto-wave" d="M13.3 19.5C15.2 18.5 17 20.5 18.5 19.5C20 18.5 21.6 20.3 22.7 19.5V28.5H13.3V19.5Z" fill="#2DD4BF"/>
        </svg>`,
      backpack: `
        <svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs><linearGradient id="picto-bg-backpack" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#FFE4E6"/><stop offset="50%" stop-color="#FEF3C7"/><stop offset="100%" stop-color="#D1FAE5"/></linearGradient></defs>
          <rect width="36" height="36" rx="9" fill="url(#picto-bg-backpack)" stroke="#DFD9C8"/>
          <g class="picto-sway">
            <path d="M14.5 10.5C14.5 8.5 16 7 18 7C20 7 21.5 8.5 21.5 10.5" stroke="#24313D" stroke-width="2" stroke-linecap="round"/>
            <rect x="10" y="10.5" width="16" height="18.5" rx="5" fill="#F05D5E" stroke="#24313D" stroke-width="1"/>
            <rect x="12.5" y="18.5" width="11" height="7.5" rx="2.5" fill="#FFD15C" stroke="#24313D" stroke-width="0.8"/>
            <line x1="15" y1="21.5" x2="21" y2="21.5" stroke="#24313D" stroke-width="1.5" stroke-linecap="round"/>
          </g>
        </svg>`,
      bag: `
        <svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs><linearGradient id="picto-bg-bag" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#DBEAFE"/><stop offset="50%" stop-color="#EDE9FE"/><stop offset="100%" stop-color="#FEF3C7"/></linearGradient></defs>
          <rect width="36" height="36" rx="9" fill="url(#picto-bg-bag)" stroke="#D4DDF0"/>
          <g class="picto-sway">
            <path d="M14 11C14 8.8 15.8 7 18 7C20.2 7 22 8.8 22 11" stroke="#1E293B" stroke-width="2" stroke-linecap="round"/>
            <rect x="9" y="11" width="18" height="17" rx="4.5" fill="#3B6FD8" stroke="#1E293B" stroke-width="0.9"/>
            <rect x="12" y="18" width="12" height="7" rx="2" fill="#6CE5C5" stroke="#1E293B" stroke-width="0.8"/>
          </g>
        </svg>`,
      book: `
        <svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs><linearGradient id="picto-bg-book" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#FEF3C7"/><stop offset="50%" stop-color="#FCE7F3"/><stop offset="100%" stop-color="#E0E7FF"/></linearGradient></defs>
          <rect width="36" height="36" rx="9" fill="url(#picto-bg-book)" stroke="#E3D9CC"/>
          <path d="M7 11.5C7 10.4 7.9 9.5 9 9.5H16.5C17.3 9.5 18 10.2 18 11V26.5C16.5 25.5 14 25 9 25.5C7.9 25.6 7 24.7 7 23.6V11.5Z" fill="#FFFFFF" stroke="#F59E0B" stroke-width="1.8"/>
          <path d="M29 11.5C29 10.4 28.1 9.5 27 9.5H19.5C18.7 9.5 18 10.2 18 11V26.5C19.5 25.5 22 25 27 25.5C28.1 25.6 29 24.7 29 23.6V11.5Z" fill="#FFFDF7" stroke="#3B82F6" stroke-width="1.8"/>
          <g class="picto-glow">
            <line x1="10.5" y1="14" x2="15" y2="14" stroke="#EF4444" stroke-width="1.6" stroke-linecap="round"/>
            <line x1="10.5" y1="18" x2="15" y2="18" stroke="#10B981" stroke-width="1.6" stroke-linecap="round"/>
            <line x1="21" y1="14" x2="25.5" y2="14" stroke="#8B5CF6" stroke-width="1.6" stroke-linecap="round"/>
            <line x1="21" y1="18" x2="25.5" y2="18" stroke="#F59E0B" stroke-width="1.6" stroke-linecap="round"/>
          </g>
        </svg>`,
      bowl: `
        <svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs><linearGradient id="picto-bg-bowl" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#FFEDD5"/><stop offset="50%" stop-color="#FEE2E2"/><stop offset="100%" stop-color="#E0F2FE"/></linearGradient></defs>
          <rect width="36" height="36" rx="9" fill="url(#picto-bg-bowl)" stroke="#EAD9CA"/>
          <path class="picto-steam" d="M14 13C13 11 15 9.5 14 7.5" stroke="#F97316" stroke-width="1.7" stroke-linecap="round"/>
          <path class="picto-steam delay" d="M21.5 13C20.5 11 22.5 9.5 21.5 7.5" stroke="#EC4899" stroke-width="1.7" stroke-linecap="round"/>
          <path d="M8 17H28C28 23.5 23.5 28 18 28C12.5 28 8 23.5 8 17Z" fill="#FB923C" stroke="#24313D" stroke-width="0.9"/>
          <rect x="13" y="27.5" width="10" height="2.3" rx="1" fill="#EA580C"/>
        </svg>`,
      fruit: `
        <svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs><linearGradient id="picto-bg-fruit" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#FFE4E6"/><stop offset="50%" stop-color="#DCFCE7"/><stop offset="100%" stop-color="#FEF9C3"/></linearGradient></defs>
          <rect width="36" height="36" rx="9" fill="url(#picto-bg-fruit)" stroke="#E5D5D8"/>
          <path d="M18 11.5C14.5 10.5 10.5 13 10.5 18.5C10.5 24 14 28.5 17 28.5C17.8 28.5 18.2 28 18.5 28C18.8 28 19.2 28.5 20 28.5C23 28.5 25.5 24 25.5 18.5C25.5 13 21.5 10.5 18 11.5Z" fill="#EF4444" stroke="#24313D" stroke-width="0.9"/>
          <ellipse cx="14.5" cy="17" rx="1.6" ry="3.2" transform="rotate(-15 14.5 17)" fill="#FFFFFF" opacity="0.45"/>
          <path d="M18 11.5C18 9.2 19 7.8 20.5 7" stroke="#6E4E37" stroke-width="1.8" stroke-linecap="round"/>
          <path class="picto-sway" d="M18.5 10.5C19.5 7.5 23 7 24.5 9C23 11 20 11.5 18.5 10.5Z" fill="#22C55E" stroke="#166534" stroke-width="0.7"/>
        </svg>`,
      phone: `
        <svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs><linearGradient id="picto-bg-phone" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#E0E7FF"/><stop offset="50%" stop-color="#FCE7F3"/><stop offset="100%" stop-color="#CCFBF1"/></linearGradient></defs>
          <rect width="36" height="36" rx="9" fill="url(#picto-bg-phone)" stroke="#D4DDF0"/>
          <rect x="11.5" y="6.5" width="13" height="23" rx="3" fill="#3B82F6" stroke="#1E293B" stroke-width="1"/>
          <rect class="picto-glow" x="13.2" y="9.2" width="9.6" height="16.5" rx="1.5" fill="#7DD3FC"/>
          <circle cx="16" cy="14" r="1.3" fill="#F43F5E"/>
          <circle cx="20" cy="14" r="1.3" fill="#FBBF24"/>
          <circle cx="18" cy="18.5" r="1.3" fill="#34D399"/>
          <circle cx="18" cy="27.5" r="1" fill="#FFFFFF"/>
        </svg>`,
      laptop: `
        <svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs><linearGradient id="picto-bg-laptop" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#DBEAFE"/><stop offset="50%" stop-color="#EDE9FE"/><stop offset="100%" stop-color="#D1FAE5"/></linearGradient></defs>
          <rect width="36" height="36" rx="9" fill="url(#picto-bg-laptop)" stroke="#D2DCF0"/>
          <rect x="8.5" y="9" width="19" height="13.5" rx="2.2" fill="#3B6FD8" stroke="#1E293B" stroke-width="0.9"/>
          <rect class="picto-glow" x="10.5" y="11" width="15" height="9.5" rx="1" fill="#7DD3FC"/>
          <rect x="12" y="13" width="12" height="2" rx="1" fill="#FBBF24"/>
          <rect x="12" y="16.5" width="8" height="2" rx="1" fill="#34D399"/>
          <path d="M6 24.5H30L28.5 27H7.5L6 24.5Z" fill="#475569"/>
        </svg>`,
      mouse: `
        <svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs><linearGradient id="picto-bg-mouse" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#E0E7FF"/><stop offset="50%" stop-color="#FEF3C7"/><stop offset="100%" stop-color="#DCFCE7"/></linearGradient></defs>
          <rect width="36" height="36" rx="9" fill="url(#picto-bg-mouse)" stroke="#D4DDF0"/>
          <rect x="11.5" y="8" width="13" height="20" rx="6.5" fill="#FFFFFF" stroke="#3B6FD8" stroke-width="1.8"/>
          <line x1="18" y1="8" x2="18" y2="16.5" stroke="#3B6FD8" stroke-width="1.5"/>
          <line x1="11.5" y1="16.5" x2="24.5" y2="16.5" stroke="#3B6FD8" stroke-width="1.5"/>
          <circle class="picto-pulse" cx="15" cy="12.5" r="2.1" fill="#FF6B6B"/>
          <circle cx="21" cy="12.5" r="1.6" fill="#34D399"/>
        </svg>`,
      work_item: `
        <svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs><linearGradient id="picto-bg-work" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#DBEAFE"/><stop offset="50%" stop-color="#FCE7F3"/><stop offset="100%" stop-color="#FEF3C7"/></linearGradient></defs>
          <rect width="36" height="36" rx="9" fill="url(#picto-bg-work)" stroke="#D4DDF0"/>
          <rect x="7" y="10" width="16" height="12" rx="2" fill="#3B6FD8" stroke="#1E293B" stroke-width="0.8"/>
          <rect class="picto-glow" x="9" y="12" width="12" height="8" rx="1" fill="#7DD3FC"/>
          <path d="M5.5 23.5H24.5L23.2 25.8H6.8L5.5 23.5Z" fill="#475569"/>
          <rect x="21" y="14" width="9" height="12.5" rx="1.6" fill="#FFD15C" stroke="#B45309" stroke-width="1.3"/>
          <line x1="23" y1="18" x2="28" y2="18" stroke="#EF4444" stroke-width="1.4" stroke-linecap="round"/>
          <line x1="23" y1="21" x2="27" y2="21" stroke="#10B981" stroke-width="1.4" stroke-linecap="round"/>
        </svg>`
    };

    return icons[itemId] || icons.book;
  }

  function renderMission() {
    const mission = data.missions.find((m) => m.id === activeMissionId) || data.missions[0];
    missionDescEl.textContent = mission.description;
    missionChecklistEl.innerHTML = "";

    let completedCount = 0;
    mission.items.forEach((item) => {
      const done = Boolean(missionProgress[item.id]);
      if (done) completedCount++;

      const li = document.createElement("li");
      li.className = `mission-item ${done ? "done" : ""}`;
      li.innerHTML = `
        <span class="mission-status-mark">${done ? "✔" : "○"}</span>
        <span class="mission-picto" aria-hidden="true">${getMissionItemIcon(item.id)}</span>
        <span class="mission-item-label">${item.label}</span>
      `;
      missionChecklistEl.appendChild(li);
    });

    const total = mission.items.length;
    if (missionProgressPillEl) {
      missionProgressPillEl.textContent = `${completedCount} / ${total} passos`;
    }
    if (missionProgressBarEl) {
      const pct = total > 0 ? Math.round((completedCount / total) * 100) : 0;
      missionProgressBarEl.style.width = `${pct}%`;
    }

    if (completedCount === total) {
      missionCompleteEl.classList.remove("hidden");
    } else {
      missionCompleteEl.classList.add("hidden");
    }
  }

  function updateMissionWithDetections(filteredPredictions) {
    const mission = data.missions.find((m) => m.id === activeMissionId);
    if (!mission) return;

    let newlyFound = false;
    const detectedClasses = new Set(filteredPredictions.map((p) => p.class));

    mission.items.forEach((item) => {
      if (!missionProgress[item.id]) {
        const matched = item.cocoClasses.some((cls) => detectedClasses.has(cls));
        if (matched) {
          missionProgress[item.id] = true;
          newlyFound = true;
        }
      }
    });

    if (newlyFound) {
      const allDone = mission.items.every((item) => Boolean(missionProgress[item.id]));
      renderMission();
      if (allDone) {
        showChildMissionReward(mission.title, mission.profile);
      } else {
        playGentleChime(false);
      }
    }
  }

  /* ---------- Desenho no Canvas (alinhamento object-fit: contain) ---------- */
  function syncCanvasSize() {
    const rect = stageEl.getBoundingClientRect();
    canvasEl.width = Math.max(1, Math.round(rect.width));
    canvasEl.height = Math.max(1, Math.round(rect.height));
  }

  function clearCanvas() {
    syncCanvasSize();
    ctx.clearRect(0, 0, canvasEl.width, canvasEl.height);
  }

  function drawDetections(predictions, sourceWidth, sourceHeight) {
    syncCanvasSize();
    ctx.clearRect(0, 0, canvasEl.width, canvasEl.height);

    if (!sourceWidth || !sourceHeight) return;

    // Calcular retângulo real onde o vídeo/imagem aparece com object-fit: contain
    const scale = Math.min(canvasEl.width / sourceWidth, canvasEl.height / sourceHeight);
    const drawWidth = sourceWidth * scale;
    const drawHeight = sourceHeight * scale;
    const offsetX = (canvasEl.width - drawWidth) / 2;
    const offsetY = (canvasEl.height - drawHeight) / 2;

    predictions.forEach((pred) => {
      const [x, y, width, height] = pred.bbox;
      const boxX = offsetX + x * scale;
      const boxY = offsetY + y * scale;
      const boxW = width * scale;
      const boxH = height * scale;

      const color = getCategoryColor(pred.class);
      const labelPt = translateCocoClass(pred.class);
      const percent = Math.round(pred.score * 100);
      const text = `${labelPt} (${percent}%)`;

      // Caixa
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.strokeRect(boxX, boxY, boxW, boxH);

      // Etiqueta legível
      ctx.font = "600 13px 'Segoe UI', system-ui, sans-serif";
      const textWidth = ctx.measureText(text).width;
      const labelY = Math.max(22, boxY);

      ctx.fillStyle = color;
      ctx.fillRect(boxX, labelY - 22, textWidth + 14, 22);

      ctx.fillStyle = "#ffffff";
      ctx.fillText(text, boxX + 7, labelY - 6);
    });
  }

  function renderDetectedTags(filteredPredictions) {
    lastDetections = filteredPredictions;
    detectedTagsEl.innerHTML = "";

    if (isCameraActive && cocoModel) {
      const objLabel = filteredPredictions.length === 1 ? "objeto" : "objetos";
      modelStatusEl.textContent = `Câmara Ativa · ${filteredPredictions.length} ${objLabel}`;
      modelStatusEl.className = "status-badge ready";
    }

    if (!filteredPredictions.length) {
      const empty = document.createElement("span");
      empty.className = "tag-empty";
      empty.textContent =
        isCameraActive && isLowLight
          ? `Ambiente escuro — aproxima o objeto da luz (mín. ${Math.round(minConfidence * 100)}%)`
          : `Nenhum objeto acima de ${Math.round(minConfidence * 100)}%`;
      detectedTagsEl.appendChild(empty);
      return;
    }

    // Agrupar por classe com maior confiança
    const unique = new Map();
    filteredPredictions.forEach((pred) => {
      const prev = unique.get(pred.class);
      if (!prev || pred.score > prev.score) {
        unique.set(pred.class, pred);
      }
    });

    unique.forEach((pred) => {
      const span = document.createElement("span");
      span.className = "detected-tag";
      span.style.borderColor = getCategoryColor(pred.class);
      span.textContent = `${translateCocoClass(pred.class)} · ${Math.round(pred.score * 100)}%`;
      detectedTagsEl.appendChild(span);
    });
  }

  /* ---------- Estabilização e Luminosidade ---------- */
  function stabilizeDetections(filtered) {
    const now = performance.now();
    const currentClasses = new Set();

    filtered.forEach((pred) => {
      currentClasses.add(pred.class);
      stabilizedCache.set(pred.class, { pred, seenAt: now });
    });

    const result = [...filtered];
    for (const [cls, entry] of stabilizedCache.entries()) {
      if (!currentClasses.has(cls)) {
        if (now - entry.seenAt <= STABILIZE_HOLD_MS && entry.pred.score >= minConfidence) {
          result.push(entry.pred);
        } else {
          stabilizedCache.delete(cls);
        }
      }
    }
    return result;
  }

  function checkWebcamBrightness() {
    const now = performance.now();
    if (now - lastLightCheckTimestamp < 2000) return;
    lastLightCheckTimestamp = now;

    try {
      const sample = document.createElement("canvas");
      sample.width = 24;
      sample.height = 18;
      const sCtx = sample.getContext("2d");
      sCtx.drawImage(videoEl, 0, 0, 24, 18);
      const data = sCtx.getImageData(0, 0, 24, 18).data;
      let totalLuma = 0;
      for (let i = 0; i < data.length; i += 4) {
        totalLuma += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      }
      const avgLuma = totalLuma / (24 * 18);
      isLowLight = avgLuma < 45;
    } catch {
      isLowLight = false;
    }
  }

  /* ---------- Deteção em Tempo Real (Passos 4 e 5) ---------- */
  async function detectWebcamFrame() {
    if (!isCameraActive) return;

    const now = performance.now();
    if (
      cocoModel &&
      !isDetectingFrame &&
      now - lastDetectTimestamp >= DETECT_INTERVAL_MS &&
      videoEl.readyState >= 2 &&
      videoEl.videoWidth > 0
    ) {
      isDetectingFrame = true;
      lastDetectTimestamp = now;
      try {
        checkWebcamBrightness();
        const predictions = await cocoModel.detect(videoEl, 20, 0.3);
        const filtered = predictions.filter((p) => p.score >= minConfidence);
        const stable = stabilizeDetections(filtered);
        drawDetections(stable, videoEl.videoWidth, videoEl.videoHeight);
        renderDetectedTags(stable);
        updateMissionWithDetections(stable);
      } catch (err) {
        console.error("Erro na deteção de frame:", err);
      } finally {
        isDetectingFrame = false;
      }
    }

    animationFrameId = requestAnimationFrame(detectWebcamFrame);
  }

  async function detectStaticImage() {
    if (!cocoModel) {
      alert("O modelo de visão ainda está a carregar. Aguarda alguns segundos.");
      return;
    }
    if (!imgEl.naturalWidth) return;

    stabilizedCache.clear();
    const predictions = await cocoModel.detect(imgEl, 20, 0.3);
    const filtered = predictions.filter((p) => p.score >= minConfidence);
    drawDetections(filtered, imgEl.naturalWidth, imgEl.naturalHeight);
    renderDetectedTags(filtered);
    updateMissionWithDetections(filtered);
  }

  function updateResetButtonState() {
    if (!resetVisionBtn) return;
    const hasSceneDesc = !sceneCardEl.classList.contains("hidden");
    const hasAnyContent =
      isCameraActive || hasUploadedImage || lastDetections.length > 0 || hasSceneDesc;
    resetVisionBtn.disabled = !hasAnyContent;
  }

  function resetVisionPanel() {
    hideChildMissionReward();
    hasUploadedImage = false;
    imgEl.onload = null;
    imgEl.removeAttribute("src");
    imgEl.classList.add("hidden");

    stopWebcam();

    placeholderEl.classList.remove("hidden");
    clearCanvas();
    renderDetectedTags([]);

    sceneCardEl.classList.add("hidden");
    sceneTextEl.textContent = "";
    sceneTimeEl.textContent = "";

    updateResetButtonState();
  }

  /* ---------- Câmara + Consentimento RGPD (Passo 3 e Refinamento) ---------- */
  function requestCameraStart() {
    if (hasRgpdConsent) {
      startWebcam();
    } else {
      rgpdModalEl.classList.remove("hidden");
    }
  }

  async function startWebcam() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      alert(
        "O navegador não disponibilizou a câmara. Confirma se abriste o programa através de http://localhost (usando o ficheiro Iniciar_Olhar_Amigo.bat)."
      );
      return;
    }

    try {
      stopWebcam();
      stabilizedCache.clear();
      try {
        mediaStream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 1280 },
            height: { ideal: 720 }
          },
          audio: false
        });
      } catch (hdErr) {
        if (hdErr.name === "OverconstrainedError") {
          mediaStream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false
          });
        } else {
          throw hdErr;
        }
      }

      videoEl.srcObject = mediaStream;
      await videoEl.play();

      isCameraActive = true;
      hasUploadedImage = false;

      imgEl.classList.add("hidden");
      placeholderEl.classList.add("hidden");
      videoEl.classList.remove("hidden");

      startCamBtn.classList.add("hidden");
      stopCamBtn.classList.remove("hidden");
      if (visionPanelIconEl) {
        visionPanelIconEl.classList.add("cam-live");
      }
      updateResetButtonState();

      detectWebcamFrame();
    } catch (err) {
      console.error("Erro ao aceder à webcam:", err);

      let motivo = `Detalhe técnico: ${err.name || "Erro"} — ${err.message || "desconhecido"}`;
      if (err.name === "NotAllowedError" || err.name === "PermissionDeniedError") {
        motivo =
          "Acesso negado. Verifica:\n1. O ícone de câmara/cadeado ao lado de http://localhost:8080 na barra de endereços (escolhe 'Permitir').\n2. No Windows: Definições > Privacidade e segurança > Câmara (ativa o acesso para o navegador).";
      } else if (err.name === "NotFoundError" || err.name === "DevicesNotFoundError") {
        motivo =
          "Nenhuma câmara foi detetada neste computador. Confirma se a webcam está ligada ou usa 'Carregar Imagem'.";
      } else if (err.name === "NotReadableError" || err.name === "TrackStartError") {
        motivo =
          "A câmara já está a ser usada por outro programa (ex.: Câmara do Windows, Zoom, Teams, Discord ou OBS). Fecha esse programa e tenta novamente.";
      }

      alert(`Não foi possível ativar a câmara.\n\n${motivo}`);
    }
  }

  function stopWebcam() {
    isCameraActive = false;
    isDetectingFrame = false;
    isLowLight = false;
    stabilizedCache.clear();
    if (animationFrameId) {
      cancelAnimationFrame(animationFrameId);
      animationFrameId = null;
    }
    if (mediaStream) {
      mediaStream.getTracks().forEach((track) => track.stop());
      mediaStream = null;
    }
    videoEl.srcObject = null;
    videoEl.classList.add("hidden");
    stopCamBtn.classList.add("hidden");
    startCamBtn.classList.remove("hidden");
    if (visionPanelIconEl) {
      visionPanelIconEl.classList.remove("cam-live");
    }

    if (!hasUploadedImage) {
      placeholderEl.classList.remove("hidden");
      clearCanvas();
      renderDetectedTags([]);
    }
    if (cocoModel) {
      modelStatusEl.textContent = "Modelo de Visão Pronto";
      modelStatusEl.className = "status-badge ready";
    }
    updateResetButtonState();
  }

  /* ---------- Carregar Imagem Alternativa (Passo 6) ---------- */
  function handleImageUpload(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;

    stopWebcam();

    const reader = new FileReader();
    reader.onload = (e) => {
      imgEl.onload = () => {
        hasUploadedImage = true;
        placeholderEl.classList.add("hidden");
        imgEl.classList.remove("hidden");
        detectStaticImage();
        updateResetButtonState();
      };
      imgEl.src = e.target.result;
    };
    reader.readAsDataURL(file);

    // Permitir selecionar o mesmo ficheiro novamente se necessário
    event.target.value = "";
  }

  /* ---------- Captura de Frame e Descrição com OpenRouter Visão (Passo 8) ---------- */
  function captureCurrentFrameBase64() {
    let source = null;
    let srcW = 0;
    let srcH = 0;

    if (isCameraActive && videoEl.videoWidth > 0) {
      source = videoEl;
      srcW = videoEl.videoWidth;
      srcH = videoEl.videoHeight;
    } else if (hasUploadedImage && imgEl.naturalWidth > 0) {
      source = imgEl;
      srcW = imgEl.naturalWidth;
      srcH = imgEl.naturalHeight;
    }

    if (!source) return null;

    const maxDim = 640;
    const scale = Math.min(1, maxDim / Math.max(srcW, srcH));
    const offscreen = document.createElement("canvas");
    offscreen.width = Math.round(srcW * scale);
    offscreen.height = Math.round(srcH * scale);

    const offCtx = offscreen.getContext("2d");
    offCtx.drawImage(source, 0, 0, offscreen.width, offscreen.height);
    return offscreen.toDataURL("image/jpeg", 0.78);
  }

  async function describeSceneWithAI() {
    const imageDataUrl = captureCurrentFrameBase64();
    if (!imageDataUrl) {
      const aviso =
        "Ativa primeiro a câmara ou carrega uma imagem para que eu possa descrever o que está na cena.";
      sceneCardEl.classList.remove("hidden");
      sceneTextEl.textContent = aviso;
      if (window.OlharAmigoBridge) {
        window.OlharAmigoBridge.postVisionMessageToChat(aviso, true);
      }
      updateResetButtonState();
      return;
    }

    const bridge = window.OlharAmigoBridge;
    const apiKey = bridge ? bridge.getApiKey() : "";
    if (!apiKey) {
      const msgSemChave =
        "Para usar 'Descrever Cena com IA', falta configurar a tua chave API da OpenRouter em config.js ou no botão 'API & Modelos'.";
      sceneCardEl.classList.remove("hidden");
      sceneTextEl.textContent = msgSemChave;
      if (bridge) bridge.postVisionMessageToChat(msgSemChave, true);
      updateResetButtonState();
      return;
    }

    const profile = bridge ? bridge.getProfile() : "child";
    const modelId = bridge ? bridge.getSelectedModel() : window.APP_CONFIG.VISION_MODEL;
    const detectedList = lastDetections.map((d) => translateCocoClass(d.class)).join(", ");

    const promptText =
      profile === "child"
        ? `És o Olhar Amigo a ajudar uma criança autista em idade escolar. Descreve em português simples e frases curtas o que está nesta imagem e dá 1 a 3 passos práticos de organização (ex.: arrumar, preparar mochila). Evita metáforas. Objetos já detetados localmente: ${detectedList || "nenhum confirmado"}.`
        : `És o Olhar Amigo a apoiar um jovem adulto autista na autonomia do dia a dia. Descreve de forma clara, objetiva e respeitosa em português o que aparece na imagem e sugere até 3 passos práticos úteis para organização, refeição ou saída. Objetos detetados localmente: ${detectedList || "nenhum confirmado"}.`;

    describeSceneBtn.disabled = true;
    describeSceneBtn.textContent = "⏳ A analisar cena...";

    const fallbacks = Array.isArray(window.APP_CONFIG.FREE_FALLBACK_MODELS)
      ? window.APP_CONFIG.FREE_FALLBACK_MODELS
      : [];
    const candidateModels = [...new Set([modelId, ...fallbacks])];

    try {
      let description = "";
      let lastError = null;

      for (const candidateModel of candidateModels) {
        try {
          const response = await fetch(window.APP_CONFIG.OPENROUTER_ENDPOINT, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${apiKey}`,
              "HTTP-Referer": window.location.origin,
              "X-Title": "Olhar Amigo"
            },
            body: JSON.stringify({
              model: candidateModel,
              messages: [
                {
                  role: "user",
                  content: [
                    { type: "text", text: promptText },
                    { type: "image_url", image_url: { url: imageDataUrl } }
                  ]
                }
              ]
            })
          });

          if (!response.ok) {
            const errPayload = await response.json().catch(() => ({}));
            const detail = errPayload.error?.message || `Código HTTP ${response.status}`;
            if (response.status === 401 || response.status === 403) {
              throw Object.assign(new Error("Chave API inválida ou sem permissão (erro 401/403)."), { fatal: true });
            }
            lastError = new Error(detail);
            continue;
          }

          const result = await response.json();
          const content = result.choices?.[0]?.message?.content?.trim();
          if (content) {
            description = content;
            break;
          }
          lastError = new Error("O modelo respondeu sem texto.");
        } catch (attemptErr) {
          if (attemptErr.fatal) throw attemptErr;
          lastError = attemptErr;
        }
      }

      if (!description) {
        // Camada 2: Se todos os servidores gratuitos de visão estiverem lotados (429/503) e houver deteções locais,
        // gerar orientação real via OpenRouter (texto) usando os objetos detetados pelo COCO-SSD
        if (detectedList) {
          const textFallbackPrompt =
            profile === "child"
              ? `És o Olhar Amigo a ajudar uma criança autista em idade escolar. Na câmara foram detetados localmente estes objetos: ${detectedList}. Explica em português simples e frases curtas o que está na mesa/cena e dá 1 a 3 passos práticos de organização.`
              : `És o Olhar Amigo a apoiar um jovem adulto autista. Na câmara foram detetados localmente estes objetos: ${detectedList}. Resume o que foi identificado e sugere até 3 passos práticos em português claro.`;

          try {
            const textResp = await fetch(window.APP_CONFIG.OPENROUTER_ENDPOINT, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${apiKey}`,
                "HTTP-Referer": window.location.origin,
                "X-Title": "Olhar Amigo"
              },
              body: JSON.stringify({
                model: window.APP_CONFIG.TEXT_MODEL || "openrouter/free",
                messages: [{ role: "user", content: textFallbackPrompt }]
              })
            });
            if (textResp.ok) {
              const textJson = await textResp.json();
              const textContent = textJson.choices?.[0]?.message?.content?.trim();
              if (textContent) {
                description = `${textContent}\n\n(ℹ️ Os servidores gratuitos de imagem da OpenRouter estavam ocupados neste momento, por isso a IA gerou estes passos a partir dos objetos detetados localmente: ${detectedList}.)`;
              }
            }
          } catch {
            // Mantém o erro original se também falhar
          }
        }
      }

      if (!description) {
        throw lastError || new Error("Nenhum modelo gratuito disponível respondeu neste momento.");
      }

      sceneCardEl.classList.remove("hidden");
      sceneTextEl.textContent = description;
      sceneTimeEl.textContent = new Date().toLocaleTimeString("pt-PT", {
        hour: "2-digit",
        minute: "2-digit"
      });

      if (bridge) {
        bridge.postVisionMessageToChat(`👁️ Análise da Cena:\n${description}`, false);
      }
    } catch (err) {
      console.error("Erro na descrição de visão:", err);
      const errMsg = `Não consegui analisar a cena via OpenRouter (${err.message}). Verifica a chave API, o modelo de visão selecionado ou a ligação à internet.`;
      sceneCardEl.classList.remove("hidden");
      sceneTextEl.textContent = errMsg;
      if (bridge) {
        bridge.postVisionMessageToChat(errMsg, true);
      }
    } finally {
      describeSceneBtn.disabled = false;
      describeSceneBtn.textContent = "✨ Descrever Cena com IA";
      updateResetButtonState();
    }
  }

  /* ---------- Event Listeners ---------- */
  startCamBtn.addEventListener("click", requestCameraStart);
  stopCamBtn.addEventListener("click", stopWebcam);
  imageUploadInput.addEventListener("change", handleImageUpload);
  describeSceneBtn.addEventListener("click", describeSceneWithAI);
  if (resetVisionBtn) {
    resetVisionBtn.addEventListener("click", resetVisionPanel);
  }

  rgpdAcceptBtn.addEventListener("click", () => {
    hasRgpdConsent = true;
    rgpdModalEl.classList.add("hidden");
    startWebcam();
  });

  rgpdCancelBtn.addEventListener("click", () => {
    rgpdModalEl.classList.add("hidden");
  });

  if (childRewardCloseBtn) {
    childRewardCloseBtn.addEventListener("click", hideChildMissionReward);
  }

  if (childRewardModalEl) {
    childRewardModalEl.addEventListener("click", (e) => {
      if (e.target === childRewardModalEl) {
        hideChildMissionReward();
      }
    });
  }

  confidenceSlider.addEventListener("input", (e) => {
    const pct = Number(e.target.value);
    minConfidence = pct / 100;
    confidenceValueEl.textContent = `${pct}%`;
    if (detectedThresholdLabelEl) {
      detectedThresholdLabelEl.textContent = `(>${pct}%)`;
    }
    if (hasUploadedImage && !isCameraActive) {
      detectStaticImage();
    }
  });

  missionSelectEl.addEventListener("change", (e) => selectMission(e.target.value));
  resetMissionBtn.addEventListener("click", () => {
    missionProgress = {};
    renderMission();
  });

  window.addEventListener("resize", () => {
    if (hasUploadedImage && !isCameraActive) {
      detectStaticImage();
    } else if (!isCameraActive) {
      clearCanvas();
    }
  });

  function setConfidencePercent(pct) {
    if (!confidenceSlider) return null;
    const clamped = Math.max(50, Math.min(90, Math.round(Number(pct) / 5) * 5));
    confidenceSlider.value = String(clamped);
    minConfidence = clamped / 100;
    confidenceValueEl.textContent = `${clamped}%`;
    if (detectedThresholdLabelEl) {
      detectedThresholdLabelEl.textContent = `(>${clamped}%)`;
    }
    if (hasUploadedImage && !isCameraActive) {
      detectStaticImage();
    }
    return clamped;
  }

  function adjustConfidencePercent(deltaPct) {
    const current = Number(confidenceSlider ? confidenceSlider.value : Math.round(minConfidence * 100));
    return setConfidencePercent(current + deltaPct);
  }

  function resetMissionProgress() {
    hideChildMissionReward();
    missionProgress = {};
    renderMission();
    const mission = data.missions.find((m) => m.id === activeMissionId) || data.missions[0];
    return mission ? mission.title : "";
  }

  function getMissionStatus() {
    const mission = data.missions.find((m) => m.id === activeMissionId) || data.missions[0];
    if (!mission) return null;
    const missingItems = mission.items
      .filter((item) => !missionProgress[item.id])
      .map((item) => item.label);
    return {
      id: mission.id,
      title: mission.title,
      total: mission.items.length,
      completedCount: mission.items.length - missingItems.length,
      missingItems
    };
  }

  function openImagePicker() {
    if (!imageUploadInput) return false;
    try {
      imageUploadInput.click();
      return true;
    } catch {
      return false;
    }
  }

  // Expor helpers para o módulo chatbot.js
  window.OlharAmigoVision = {
    describeSceneWithAI,
    selectMission,
    selectMissionForProfile,
    requestCameraStart,
    stopWebcam,
    resetVisionPanel,
    setConfidencePercent,
    adjustConfidencePercent,
    resetMissionProgress,
    getMissionStatus,
    openImagePicker,
    getDetectedSummary() {
      if (!lastDetections.length) return "";
      const labels = [...new Set(lastDetections.map((d) => translateCocoClass(d.class)))];
      return labels.join(", ");
    }
  };

  // Inicialização
  populateMissions("child");
  loadCocoModel();
})();
