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

  // Modelo gratuito inteligente da OpenRouter (suporta texto e visão automaticamente)
  TEXT_MODEL: "openrouter/free",
  VISION_MODEL: "openrouter/free",

  // Lista de modelos disponíveis para experimentar no seletor (Tutorial S4 - Passo 7)
  AVAILABLE_MODELS: [
    { id: "openrouter/free", label: "OpenRouter Free (Automático Texto + Visão)" },
    { id: "google/gemma-4-31b-it:free", label: "Google Gemma 4 31B (Gratuito + Visão)" },
    { id: "google/gemini-2.0-flash-001", label: "Google Gemini 2.0 Flash (Visão Rápida)" },
    { id: "google/gemini-2.5-flash", label: "Google Gemini 2.5 Flash (Avançado)" }
  ]
};
