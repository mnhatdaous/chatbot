import { useState, useRef, useEffect } from "react";
import "./Sidebar.css";

export default function Sidebar({
  chats,
  activeChatId,
  onNewChat,
  onSelectChat,
  onRenameChat,
  onDeleteChat,
}) {
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const inputRef = useRef(null);

  useEffect(() => {
    if (editingId && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editingId]);

  function handleDoubleClick(chat) {
    setEditingId(chat._id);
    setEditTitle(chat.title);
  }

  function handleRenameSubmit(id) {
    const trimmed = editTitle.trim();
    if (trimmed && trimmed !== chats.find((c) => c._id === id)?.title) {
      onRenameChat(id, trimmed);
    }
    setEditingId(null);
  }

  function handleKeyDown(e, id) {
    if (e.key === "Enter") {
      handleRenameSubmit(id);
    } else if (e.key === "Escape") {
      setEditingId(null);
    }
  }

  return (
    <aside className="sidebar">
      <button className="new-chat-btn" onClick={onNewChat}>
        + New Chat
      </button>
      <div className="chat-list">
        {chats.map((chat) => (
          <div
            key={chat._id}
            className={`chat-item ${chat._id === activeChatId ? "active" : ""}`}
            onClick={() => editingId !== chat._id && onSelectChat(chat._id)}
            onDoubleClick={() => handleDoubleClick(chat)}
          >
            {editingId === chat._id ? (
              <input
                ref={inputRef}
                className="chat-title-input"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                onBlur={() => handleRenameSubmit(chat._id)}
                onKeyDown={(e) => handleKeyDown(e, chat._id)}
              />
            ) : (
              <span className="chat-title">{chat.title}</span>
            )}
            <button
              className="delete-btn"
              onClick={(e) => {
                e.stopPropagation();
                onDeleteChat(chat._id);
              }}
            >
              &times;
            </button>
          </div>
        ))}
      </div>
    </aside>
  );
}
