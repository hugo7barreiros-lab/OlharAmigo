/**
 * Configuração da API OpenRouter — Olhar Amigo
 * Tutorial S4 (Passo 6.2) e Tutorial S5 (Passo 8.1)
 *
 * INSTRUÇÕES:
 * 1. Cria uma conta gratuita em https://openrouter.ai
 * 2. Gera uma chave API em https://openrouter.ai/keys
 * 3. Substitui "COLOCA_AQUI_A_TUA_CHAVE_OPENROUTER" pela tua chave (começa por sk-or-v1-...)
 *    ou cria um ficheiro config.local.js (ignorado pelo Git) com a tua chave.
 *    (Ou cola diretamente no botão "Configurações / API" dentro da aplicação.)
 */
window.APP_CONFIG = {
  OPENROUTER_API_KEY: "COLOCA_AQUI_A_TUA_CHAVE_OPENROUTER",
  OPENROUTER_ENDPOINT: "https://openrouter.ai/api/v1/chat/completions",

  // Modelo gratuito da OpenRouter (texto funciona direto; visão tenta modelos multimodais)
  TEXT_MODEL: "openrouter/free",
  VISION_MODEL: "google/gemma-4-26b-a4b-it:free",

  // Modelos gratuitos de reserva automáticos caso um fornecedor dê erro temporário
  FREE_FALLBACK_MODELS: [
    "openrouter/free",
    "google/gemma-4-26b-a4b-it:free",
    "google/gemma-4-31b-it:free",
    "nvidia/nemotron-3.5-super-vl:free",
    "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free"
  ],

  // Lista de modelos disponíveis para experimentar no seletor (Tutorial S4 - Passo 7)
  AVAILABLE_MODELS: [
    { id: "openrouter/free", label: "OpenRouter Free (Automático)" },
    { id: "google/gemma-4-26b-a4b-it:free", label: "Google Gemma 4 26B (Gratuito + Visão)" },
    { id: "google/gemma-4-31b-it:free", label: "Google Gemma 4 31B (Gratuito + Visão)" },
    { id: "nvidia/nemotron-3.5-super-vl:free", label: "NVIDIA Nemotron 3.5 VL (Gratuito + Visão)" },
    { id: "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free", label: "NVIDIA Nemotron 3 Nano Omni (Gratuito + Visão)" },
    { id: "google/gemini-2.0-flash-001", label: "Google Gemini 2.0 Flash (Visão Rápida)" },
    { id: "google/gemini-2.5-flash", label: "Google Gemini 2.5 Flash (Avançado)" }
  ]
};
