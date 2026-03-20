const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema(
  {
    role: { type: String, enum: ["user", "assistant"], required: true },
    content: { type: String, default: "" },
    files: [
      {
        originalName: String,
        path: String,
        mimetype: String,
      },
    ],
  },
  { timestamps: true },
);

const chatSchema = new mongoose.Schema(
  {
    title: { type: String, default: "New Chat" },
    messages: [messageSchema],
  },
  { timestamps: true },
);

module.exports = mongoose.model("Chat", chatSchema);
