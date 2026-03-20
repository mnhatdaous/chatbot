import { useState, useEffect } from "react";
import Sidebar from "./components/Sidebar";
import ChatWindow from "./components/ChatWindow";
import {
  fetchChats,
  fetchChat,
  createChat,
  updateChatTitle,
  deleteChat,
} from "./api";
import "./App.css";

function getChatIdFromUrl() {
  const match = window.location.pathname.match(/^\/chat\/(.+)/);
  return match ? match[1] : null;
}

function updateUrl(chatId) {
  const url = chatId ? `/chat/${chatId}` : "/";
  window.history.replaceState(null, "", url);
}

export default function App() {
  const [chats, setChats] = useState([]);
  const [activeChat, setActiveChat] = useState(null);
  useEffect(() => {
    loadChats().then(() => {
      const chatId = getChatIdFromUrl();
      if (chatId) {
        fetchChat(chatId)
          .then((chat) => {
            if (chat._id) setActiveChat(chat);
          })
          .catch(() => updateUrl(null));
      }
    });
  }, []);

  async function loadChats() {
    const data = await fetchChats();
    setChats(data);
  }

  async function handleNewChat() {
    const chat = await createChat();
    const fullChat = await fetchChat(chat._id);
    setChats((prev) => [chat, ...prev]);
    setActiveChat(fullChat);
    updateUrl(chat._id);
  }

  async function handleSelectChat(id) {
    const chat = await fetchChat(id);
    setActiveChat(chat);
    updateUrl(id);
  }

  async function handleRenameChat(id, title) {
    setChats((prev) => prev.map((c) => (c._id === id ? { ...c, title } : c)));
    await updateChatTitle(id, title);
    if (activeChat?._id === id) {
      setActiveChat((prev) => ({ ...prev, title }));
    }
  }

  async function handleDeleteChat(id) {
    await deleteChat(id);
    setChats((prev) => prev.filter((c) => c._id !== id));
    if (activeChat?._id === id) {
      setActiveChat(null);
      updateUrl(null);
    }
  }

  function handleChatUpdated(updatedChat) {
    setActiveChat(updatedChat);
    setChats((prev) =>
      prev.map((c) =>
        c._id === updatedChat._id
          ? { ...c, title: updatedChat.title, updatedAt: updatedChat.updatedAt }
          : c,
      ),
    );
  }

  return (
    <div className="app">
      <Sidebar
        chats={chats}
        activeChatId={activeChat?._id}
        onNewChat={handleNewChat}
        onSelectChat={handleSelectChat}
        onRenameChat={handleRenameChat}
        onDeleteChat={handleDeleteChat}
      />
      <ChatWindow chat={activeChat} onChatUpdated={handleChatUpdated} />
    </div>
  );
}
