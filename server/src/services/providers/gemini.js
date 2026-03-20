const { GoogleGenAI, createPartFromUri } = require("@google/genai");
const path = require("path");
const BaseProvider = require("./base");

class GeminiProvider extends BaseProvider {
  constructor(opts) {
    super(opts);
    this.client = new GoogleGenAI({ apiKey: this.apiKey });
  }

  async call(messages) {
    const lastMsg = messages[messages.length - 1];
    const history = messages.slice(0, -1);

    // Build history (text only — files only matter for the latest message)
    const chatHistory = history.map((msg) => ({
      role: msg.role === "assistant" ? "model" : "user",
      parts: [{ text: msg.content ?? "" }],
    }));

    // Build parts for the latest message
    const parts = await this.#buildParts(lastMsg);

    const chat = this.client.chats.create({
      model: this.model,
      history: chatHistory,
    });

    const response = await chat.sendMessage({ message: parts });
    return response.text;
  }

  static SUPPORTED_MIMES = [
    "image/png", "image/jpeg", "image/webp", "image/gif",
    "audio/mp3", "audio/mpeg", "audio/wav", "audio/ogg",
    "video/mp4", "video/webm", "video/mpeg",
    "application/pdf",
    "text/plain", "text/csv", "text/html",
  ];

  async #buildParts(message) {
    const parts = [];

    // Upload and attach files
    if (message.files?.length) {
      for (const file of message.files) {
        if (!GeminiProvider.SUPPORTED_MIMES.includes(file.mimetype)) {
          throw new Error(
            `Unsupported file type: ${file.mimetype} (${file.originalName}). Supported: images, audio, video, PDF, and text files.`,
          );
        }
        const uploaded = await this.#uploadFile(file.path, file.mimetype);
        parts.push(createPartFromUri(uploaded.uri, uploaded.mimeType));
      }
    }

    // Add text content (always include — Gemini requires at least one text part)
    parts.push({ text: message.content || "Describe this file." });

    return parts;
  }

  async #uploadFile(filePath, mimetype) {
    const absolutePath = path.resolve(filePath);
    const uploaded = await this.client.files.upload({
      file: absolutePath,
      config: { mimeType: mimetype },
    });
    console.log(`[Gemini] Uploaded file: ${absolutePath} -> ${uploaded.uri}`);
    return uploaded;
  }
}

module.exports = GeminiProvider;
