const GeminiProvider = require("./providers/gemini");

const PROVIDERS = {
  gemini: {
    class: GeminiProvider,
    defaultModel: "gemini-2.5-flash",
    envKey: "GEMINI_API_KEY",
  },
};

class AIService {
  static #instance = null;

  #provider;
  #providerName;

  constructor() {
    if (AIService.#instance) {
      return AIService.#instance;
    }

    const name = process.env.AI_PROVIDER || "gemini";
    const config = PROVIDERS[name];

    if (!config) {
      throw new Error(
        `Unknown AI_PROVIDER "${name}". Available: ${Object.keys(PROVIDERS).join(", ")}`,
      );
    }

    const apiKey = process.env[config.envKey];
    if (!apiKey) {
      throw new Error(`${config.envKey} is not set`);
    }

    const model = process.env.AI_MODEL || config.defaultModel;

    this.#provider = new config.class({ apiKey, model });
    this.#providerName = `${name}/${model}`;

    console.log(`[AIService] Initialized ${this.#providerName}`);

    AIService.#instance = this;
  }

  static getInstance() {
    if (!AIService.#instance) {
      new AIService();
    }
    return AIService.#instance;
  }

  async generateResponse(messages) {
    const maxMessages = parseInt(process.env.AI_MAX_MESSAGES) || 50;
    const trimmed = messages.length > maxMessages
      ? messages.slice(-maxMessages)
      : messages;

    const chatMessages = trimmed.map((m) => ({
      role: m.role,
      content: m.content,
      files: m.files || [],
    }));

    try {
      return await this.#provider.call(chatMessages);
    } catch (err) {
      console.error(`[AIService] ${this.#providerName} failed:`, err.message);
      throw err;
    }
  }
}

module.exports = AIService;
