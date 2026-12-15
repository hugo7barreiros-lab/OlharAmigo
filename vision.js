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

  const startCamBtn = document.getElementById("start-cam-btn");
  const stopCamBtn = document.getElementById("stop-cam-btn");
  const imageUploadInput = document.getElementById("image-upload");
  const describeSceneBtn = document.getElementById("describe-scene-btn");

  const confidenceSlider = document.getElementById("confidence-slider");
  const confidenceValueEl = document.getElementById("confidence-value");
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

  // Estado interno
  let cocoModel = null;
  let mediaStream = null;
  let animationFrameId = null;
  let isCameraActive = false;
  let hasUploadedImage = false;
  let hasRgpdConsent = false;
  let minConfidence = 0.5;
  let lastDetections = [];

  let activeMissionId = data.missions[0].id;
  let missionProgress = {};
  let audioCtx = null;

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

  /* ---------- Efeito Sonoro Suave (Web Audio API) ---------- */
  function playGentleChime() {
    if (!window.OlharAmigoBridge || !window.OlharAmigoBridge.isSoundEnabled()) {
      return;
    }
    try {
      if (!audioCtx) {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        audioCtx = new AudioContextClass();
      }
      if (audioCtx.state === "suspended") {
        audioCtx.resume();
      }

      const now = audioCtx.currentTime;
      const notes = [523.25, 659.25]; // Dó5 -> Mi5 suave
      notes.forEach((freq, idx) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.12);

        gain.gain.setValueAtTime(0.001, now + idx * 0.12);
        gain.gain.linearRampToValueAtTime(0.07, now + idx * 0.12 + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.12 + 0.35);

        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + idx * 0.12);
        osc.stop(now + idx * 0.12 + 0.38);
      });
    } catch (err) {
      console.warn("Não foi possível reproduzir o som suave:", err);
    }
  }

  /* ---------- Carregamento do Modelo COCO-SSD (Passo 2) ---------- */
  async function loadCocoModel() {
    try {
      modelStatusEl.textContent = "A carregar modelo COCO-SSD...";
      modelStatusEl.className = "status-badge loading";
      cocoModel = await cocoSsd.load();
      modelStatusEl.textContent = "Modelo de Visão Pronto";
      modelStatusEl.className = "status-badge ready";
    } catch (err) {
      console.error("Erro ao carregar COCO-SSD:", err);
      modelStatusEl.textContent = "Erro ao carregar modelo (verifica a internet)";
      modelStatusEl.className = "status-badge error";
    }
  }

  /* ---------- Gestão das Missões Visuais ---------- */
  function populateMissions() {
    missionSelectEl.innerHTML = "";
    data.missions.forEach((mission) => {
      const opt = document.createElement("option");
      opt.value = mission.id;
      opt.textContent = mission.title;
      missionSelectEl.appendChild(opt);
    });
    selectMission(activeMissionId);
  }

  function selectMission(missionId) {
    activeMissionId = missionId;
    missionSelectEl.value = missionId;
    missionProgress = {};
    renderMission();
  }

  function selectMissionForProfile(profile) {
    const match = data.missions.find((m) => m.profile === profile);
    if (match) {
      selectMission(match.id);
    }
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
      li.innerHTML = `<span>${done ? "✔" : "○"}</span><span>${item.label}</span>`;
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
      playGentleChime();
      renderMission();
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
      empty.textContent = `Nenhum objeto acima de ${Math.round(minConfidence * 100)}%`;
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

  /* ---------- Deteção em Tempo Real (Passos 4 e 5) ---------- */
  async function detectWebcamFrame() {
    if (!isCameraActive) return;

    if (cocoModel && videoEl.readyState >= 2 && videoEl.videoWidth > 0) {
      try {
        const predictions = await cocoModel.detect(videoEl);
        const filtered = predictions.filter((p) => p.score >= minConfidence);
        drawDetections(filtered, videoEl.videoWidth, videoEl.videoHeight);
        renderDetectedTags(filtered);
        updateMissionWithDetections(filtered);
      } catch (err) {
        console.error("Erro na deteção de frame:", err);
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

    const predictions = await cocoModel.detect(imgEl);
    const filtered = predictions.filter((p) => p.score >= minConfidence);
    drawDetections(filtered, imgEl.naturalWidth, imgEl.naturalHeight);
    renderDetectedTags(filtered);
    updateMissionWithDetections(filtered);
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
      mediaStream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: false
      });

      videoEl.srcObject = mediaStream;
      await videoEl.play();

      isCameraActive = true;
      hasUploadedImage = false;

      imgEl.classList.add("hidden");
      placeholderEl.classList.add("hidden");
      videoEl.classList.remove("hidden");

      startCamBtn.classList.add("hidden");
      stopCamBtn.classList.remove("hidden");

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

    if (!hasUploadedImage) {
      placeholderEl.classList.remove("hidden");
      clearCanvas();
      renderDetectedTags([]);
    }
    if (cocoModel) {
      modelStatusEl.textContent = "Modelo de Visão Pronto";
      modelStatusEl.className = "status-badge ready";
    }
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

    const maxDim = 960;
    const scale = Math.min(1, maxDim / Math.max(srcW, srcH));
    const offscreen = document.createElement("canvas");
    offscreen.width = Math.round(srcW * scale);
    offscreen.height = Math.round(srcH * scale);

    const offCtx = offscreen.getContext("2d");
    offCtx.drawImage(source, 0, 0, offscreen.width, offscreen.height);
    return offscreen.toDataURL("image/jpeg", 0.82);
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
          model: modelId,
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
        throw new Error(detail);
      }

      const result = await response.json();
      const description =
        result.choices?.[0]?.message?.content?.trim() ||
        "Não foi possível gerar uma descrição desta imagem.";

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
    }
  }

  /* ---------- Event Listeners ---------- */
  startCamBtn.addEventListener("click", requestCameraStart);
  stopCamBtn.addEventListener("click", stopWebcam);
  imageUploadInput.addEventListener("change", handleImageUpload);
  describeSceneBtn.addEventListener("click", describeSceneWithAI);

  rgpdAcceptBtn.addEventListener("click", () => {
    hasRgpdConsent = true;
    rgpdModalEl.classList.add("hidden");
    startWebcam();
  });

  rgpdCancelBtn.addEventListener("click", () => {
    rgpdModalEl.classList.add("hidden");
  });

  confidenceSlider.addEventListener("input", (e) => {
    const pct = Number(e.target.value);
    minConfidence = pct / 100;
    confidenceValueEl.textContent = `${pct}%`;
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

  // Expor helpers para o módulo chatbot.js
  window.OlharAmigoVision = {
    describeSceneWithAI,
    selectMissionForProfile,
    getDetectedSummary() {
      if (!lastDetections.length) return "";
      const labels = [...new Set(lastDetections.map((d) => translateCocoClass(d.class)))];
      return labels.join(", ");
    }
  };

  // Inicialização
  populateMissions();
  loadCocoModel();
})();
