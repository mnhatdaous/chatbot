import { useState, useRef, useEffect, useCallback } from "react";
import { sendMessage, fetchChat } from "../api";
import Toast from "./Toast";
import useTypingPlaceholder from "../hooks/useTypingPlaceholder";
import "./ChatWindow.css";

export default function ChatWindow({ chat, onChatUpdated }) {
  const [input, setInput] = useState("");
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [toast, setToast] = useState(null);
  const isEmpty = !chat?.messages || chat.messages.length === 0;
  const placeholder = useTypingPlaceholder(isEmpty && !input);
  const messagesEndRef = useRef(null);
  const messagesContainerRef = useRef(null);
  const fileInputRef = useRef(null);
  const textareaRef = useRef(null);
  const prevChatId = useRef(null);

  useEffect(() => {
    const isNewChat = prevChatId.current !== chat?._id;
    prevChatId.current = chat?._id;
    if (isNewChat) {
      messagesEndRef.current?.scrollIntoView({ behavior: "instant" });
    } else {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [chat?._id, chat?.messages?.length]);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height =
        Math.min(textareaRef.current.scrollHeight, 150) + "px";
    }
  }, [input]);

  const handleScroll = useCallback(async () => {
    const container = messagesContainerRef.current;
    if (!container || !chat?.hasMore || loadingMore) return;

    if (container.scrollTop < 100) {
      setLoadingMore(true);
      const oldHeight = container.scrollHeight;

      try {
        const older = await fetchChat(chat._id, {
          limit: 20,
          before: chat.total - chat.messages.length,
        });

        onChatUpdated({
          ...chat,
          messages: [...older.messages, ...chat.messages],
          hasMore: older.hasMore,
          total: older.total,
        });

        // Preserve scroll position after prepending
        requestAnimationFrame(() => {
          const newHeight = container.scrollHeight;
          container.scrollTop = newHeight - oldHeight;
        });
      } catch (err) {
        console.error("Failed to load more messages:", err);
      } finally {
        setLoadingMore(false);
      }
    }
  }, [chat, loadingMore, onChatUpdated]);

  useEffect(() => {
    const container = messagesContainerRef.current;
    if (!container) return;
    container.addEventListener("scroll", handleScroll);
    return () => container.removeEventListener("scroll", handleScroll);
  }, [handleScroll]);

  async function handleSubmit(e) {
    e.preventDefault();
    if ((!input.trim() && files.length === 0) || !chat || loading) return;

    const messageContent = input;
    const messageFiles = files;

    // Validate files before sending
    const maxSize = 10 * 1024 * 1024; // 100MB
    const invalidFile = messageFiles.find((f) => f.size > maxSize);
    if (invalidFile) {
      setToast(
        `File "${invalidFile.name}" is too large. Maximum size is 10MB.`,
      );
      return;
    }

    const previousMessages = chat.messages;

    // Show user message immediately with file previews
    const previewFiles = messageFiles.map((f) => ({
      originalName: f.name,
      mimetype: f.type,
      preview: URL.createObjectURL(f),
    }));
    const optimisticMessage = {
      role: "user",
      content: messageContent,
      files: previewFiles,
    };
    onChatUpdated({
      ...chat,
      messages: [...(previousMessages || []), optimisticMessage],
      total: (chat.total || 0) + 1,
    });

    setInput("");
    setFiles([]);
    if (fileInputRef.current) fileInputRef.current.value = "";
    setLoading(true);

    try {
      await sendMessage(chat._id, messageContent, messageFiles);
      const updated = await fetchChat(chat._id);
      onChatUpdated(updated);
    } catch (err) {
      setToast(err.message || "Failed to send message");
      // Revert optimistic message
      onChatUpdated({
        ...chat,
        messages: previousMessages,
      });
    } finally {
      setLoading(false);
    }
  }

  function handleKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  }

  function handleFileChange(e) {
    setFiles(Array.from(e.target.files));
    textareaRef.current?.focus();
  }

  if (!chat) {
    return (
      <main className="chat-window empty">
        <div className="empty-state">
          <h2>Welcome to Chatbot</h2>
          <p>Create a new chat or select an existing one to get started.</p>
        </div>
      </main>
    );
  }

  return (
    <main className="chat-window">
      <div className="messages" ref={messagesContainerRef}>
        {loadingMore && (
          <div className="loading-more">Loading older messages...</div>
        )}
        {(!chat.messages || chat.messages.length === 0) && (
          <div className="empty-chat">
            <h3>How can I help you today?</h3>
            <p>Send a message or upload a file to get started.</p>
          </div>
        )}
        {chat.messages?.map((msg, i) => (
          <div key={i} className={`message ${msg.role}`}>
            <div className="message-bubble">
              <p className="message-content">{msg.content}</p>
              {msg.files?.length > 0 && (
                <div className="message-files">
                  {msg.files.map((f, j) => {
                    const src = f.preview || `/${f.path}`;
                    return f.mimetype?.startsWith("image/") ? (
                      <a key={j} href={src} target="_blank" rel="noreferrer">
                        <img
                          src={src}
                          alt={f.originalName}
                          className="file-image"
                        />
                      </a>
                    ) : f.mimetype?.startsWith("video/") ? (
                      <video
                        key={j}
                        src={src}
                        controls
                        className="file-video"
                      />
                    ) : f.mimetype?.startsWith("audio/") ? (
                      <audio
                        key={j}
                        src={src}
                        controls
                        className="file-audio"
                      />
                    ) : (
                      <a
                        key={j}
                        href={src}
                        target="_blank"
                        rel="noreferrer"
                        className="file-link"
                      >
                        {f.originalName}
                      </a>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        ))}
        {loading && (
          <div className="message assistant">
            <div className="message-bubble">
              <span className="typing-indicator">Generating...</span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <form className="input-area" onSubmit={handleSubmit}>
        <button
          type="button"
          className="upload-btn"
          onClick={() => fileInputRef.current?.click()}
          title="Upload files"
        >
          +
        </button>
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          multiple
          hidden
        />
        <div className="input-wrapper">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            rows={1}
          />
          {files.length > 0 && (
            <div className="file-preview">
              {files.map((f, i) => (
                <span key={i} className="file-tag">
                  {f.name}
                  <button
                    type="button"
                    onClick={() =>
                      setFiles((prev) => prev.filter((_, j) => j !== i))
                    }
                  >
                    &times;
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
        <button type="submit" className="send-btn" disabled={loading}>
          Generate Free
        </button>
      </form>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
    </main>
  );
}
