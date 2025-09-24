import { useState, useEffect, useRef } from "react";

export default function ChatWindow({ chatId }) {
  const [input, setInput] = useState("");
  const [showThinking, setShowThinking] = useState(false);
  const [messages, setMessages] = useState([]);
  const messagesEndRef = useRef(null);

  const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, showThinking]);

  // Load chat history on chatId change
  useEffect(() => {
    if (!chatId) return;
    fetch(`${API_URL}/get_chat_by_id?chat_id=${chatId}`)
      .then((res) => res.json())
      .then((data) => setMessages(data.messages || []))
      .catch((err) => console.error("Error fetching chat:", err));
  }, [chatId]);

  // Send message to backend
  const sendMessage = async (message) => {
    try {
      const response = await fetch(
        `${API_URL}/chat?chat_id=${chatId}&question=${encodeURIComponent(
          message
        )}`,
        {
          method: "POST",
        }
      );
      if (!response.ok) throw new Error("Failed to send message");
      return await response.json();
    } catch (err) {
      console.error("Send failed:", err);
      return null;
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim() || !chatId) return;

    const userMessage = { type: "human", text: input };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setShowThinking(true);

    const res = await sendMessage(input);
    if (res?.answer) {
      setMessages((prev) => [...prev, { type: "ai", text: res.answer }]);
    }
    setShowThinking(false);
  };

  return (
    <div className="h-full flex flex-col bg-[#0f0f0f]">
      {/* Header */}
      <div className="p-4 border-b border-gray-800">
        <h2 className="text-xl font-semibold text-white">Research Assistant</h2>
        <p className="text-sm text-gray-400">Chat with your documents.</p>
      </div>

      {/* Messages */}
      <div className="flex-1 p-4 overflow-y-auto space-y-4">
        {messages.map((msg, index) => (
          <div
            key={index}
            className={`flex ${
              msg.type === "human" ? "justify-end" : "justify-start"
            }`}
          >
            <div
              className={`p-3 rounded-2xl max-w-[70%] text-sm shadow-md ${
                msg.type === "human"
                  ? "bg-[#4C82FB] text-white rounded-br-none"
                  : "bg-[#1c1c1c] text-gray-200 rounded-bl-none"
              }`}
            >
              {msg.text}
            </div>
          </div>
        ))}

        {showThinking && (
          <div className="flex justify-start">
            <div className="bg-[#1c1c1c] text-gray-300 p-3 rounded-2xl max-w-[70%] rounded-bl-none">
              AI is thinking...
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <form
        onSubmit={handleSend}
        className="p-4 border-t border-gray-800 flex space-x-2"
      >
        <input
          type="text"
          placeholder="Type a message..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="flex-1 p-3 rounded-lg bg-[#1c1c1c] border border-gray-600 
            text-white focus:outline-none focus:border-[#4C82FB]"
        />
        <button
          type="submit"
          className="px-6 py-2 bg-[#4C82FB] text-white rounded-lg 
            hover:bg-blue-600 transition"
        >
          Send
        </button>
      </form>
    </div>
  );
}
