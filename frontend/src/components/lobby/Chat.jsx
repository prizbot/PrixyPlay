import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";

export default function Chat({ messages, onSend, currentUsername }) {
  const [text, setText] = useState("");
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    onSend(text.trim());
    setText("");
  };

  return (
    <div className="glass flex h-full flex-col rounded-2xl">
      <div className="border-b border-white/5 px-4 py-3">
        <h3 className="text-sm font-semibold text-slate-200">Chat</h3>
      </div>
      <div ref={scrollRef} className="flex-1 space-y-2 overflow-y-auto px-4 py-3">
        {messages.map((msg, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className={msg.system ? "text-center" : ""}
          >
            {msg.system ? (
              <span className="text-xs italic text-slate-500">{msg.message}</span>
            ) : (
              <div className="text-sm">
                <span
                  className={`font-semibold ${
                    msg.username === currentUsername ? "text-accent-400" : "text-glow-teal"
                  }`}
                >
                  {msg.username}
                </span>
                <span className="ml-1.5 text-[10px] text-slate-500">
                  {new Date(msg.timestamp).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
                <p className="text-slate-300">{msg.message}</p>
              </div>
            )}
          </motion.div>
        ))}
      </div>
      <form onSubmit={handleSubmit} className="flex gap-2 border-t border-white/5 p-3">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Say something..."
          className="input-field text-sm"
        />
        <button type="submit" className="btn-secondary px-3.5 text-sm">
          Send
        </button>
      </form>
    </div>
  );
}
