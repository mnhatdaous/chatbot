const express = require("express");
const multer = require("multer");
const path = require("path");
const Chat = require("../models/Chat");
const AIService = require("../services/AIService");

const router = express.Router();

const storage = multer.diskStorage({
  destination: "uploads/",
  filename: (_req, file, cb) => {
    const unique = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, unique + path.extname(file.originalname));
  },
});
const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } });

// List all chats (summary only)
router.get("/", async (_req, res) => {
  try {
    const chats = await Chat.find()
      .select("title createdAt updatedAt")
      .sort({ updatedAt: -1 });
    res.json(chats);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get single chat with paginated messages (loads latest first)
router.get("/:id", async (req, res) => {
  try {
    const chat = await Chat.findById(req.params.id);
    if (!chat) return res.status(404).json({ error: "Chat not found" });

    const limit = parseInt(req.query.limit) || 20;
    const before = parseInt(req.query.before);
    const total = chat.messages.length;

    let end = Number.isNaN(before) ? total : Math.min(before, total);
    let start = Math.max(end - limit, 0);

    res.json({
      _id: chat._id,
      title: chat.title,
      createdAt: chat.createdAt,
      updatedAt: chat.updatedAt,
      messages: chat.messages.slice(start, end),
      total,
      hasMore: start > 0,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create new chat
router.post("/", async (_req, res) => {
  try {
    const chat = await Chat.create({ title: "New Chat", messages: [] });
    res.status(201).json(chat);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Send message & get AI response
router.post("/:id/messages", upload.array("files", 5), async (req, res) => {
  try {
    const chat = await Chat.findById(req.params.id);
    if (!chat) return res.status(404).json({ error: "Chat not found" });

    const files = (req.files || []).map((f) => ({
      originalName: f.originalname,
      path: f.path,
      mimetype: f.mimetype,
    }));

    const userMessage = {
      role: "user",
      content: req.body.content || "",
      files,
    };
    chat.messages.push(userMessage);

    // Update chat title from first message
    if (chat.messages.length === 1 && userMessage.content) {
      chat.title = userMessage.content.slice(0, 60);
    }

    // Save user message first
    await chat.save();

    try {
      const aiContent = await AIService.getInstance().generateResponse(
        chat.messages,
      );
      const aiResponse = {
        role: "assistant",
        content: aiContent,
        files: [],
      };
      chat.messages.push(aiResponse);
      await chat.save();

      res.json({
        userMessage: chat.messages[chat.messages.length - 2],
        aiMessage: chat.messages[chat.messages.length - 1],
      });
    } catch (aiErr) {
      console.error("[Chat] AI response failed:", aiErr.message);

      // For validation errors (unsupported files, etc.), return error without fallback
      if (aiErr.message.includes("Unsupported")) {
        return res.status(400).json({ error: aiErr.message });
      }

      const fallback = {
        role: "assistant",
        content:
          "Sorry, the AI service is currently unavailable. Please try again later.",
        files: [],
      };
      chat.messages.push(fallback);
      await chat.save();

      res.json({
        userMessage: chat.messages[chat.messages.length - 2],
        aiMessage: chat.messages[chat.messages.length - 1],
      });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update chat title
router.patch("/:id", async (req, res) => {
  try {
    const chat = await Chat.findById(req.params.id);
    if (!chat) return res.status(404).json({ error: "Chat not found" });
    if (req.body.title != null) chat.title = req.body.title;
    await chat.save();
    res.json(chat);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete chat
router.delete("/:id", async (req, res) => {
  try {
    await Chat.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
