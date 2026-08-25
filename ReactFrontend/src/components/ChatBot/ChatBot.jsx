import React, { useState, useRef, useEffect } from "react";
import { MessageSquare, X, Send, Sparkles, RotateCcw } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { askChatBot } from "../../services/api";
import "./ChatBot.css";

export default function ChatBot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    { role: "bot", text: "Hi there! 👋 I am CodeXO's AI Assistant. How can I help you today?" }
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleSend = async () => {
    if (!input.trim()) return;

    const userText = input.trim();
    setMessages((prev) => [...prev, { role: "user", text: userText }]);
    setInput("");
    setIsLoading(true);

    try {
      const response = await askChatBot(userText);
      
      let botResponseText = "Sorry, I couldn't process that.";
      if (typeof response.data === "string") {
        botResponseText = response.data;
      } else if (response.data && typeof response.data === "object") {
        botResponseText = response.data.output || response.data.message || response.data.text || JSON.stringify(response.data);
      }
      
      setMessages((prev) => [
        ...prev, 
        { role: "bot", text: botResponseText }
      ]);
    } catch (error) {
      console.error("Chat error:", error);
      setMessages((prev) => [
        ...prev, 
        { role: "bot", text: "⚠️ Error connecting to the server. Please try again later." }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault(); 
      handleSend();
    }
  };

  const handleReset = () => {
    setMessages([
      { role: "bot", text: "Chat history cleared. How can I help you now?" }
    ]);
  };

  return (
    <div className="chat-bot-wrapper">
      <button
        type="button"
        className={`chat-bot-toggle ${isOpen ? "active" : ""}`}
        onClick={() => setIsOpen(!isOpen)}
        title="Ask AI Assistant"
      >
        {isOpen ? <X size={22} /> : <Sparkles size={22} />}
      </button>

      {isOpen && (
        <div className="chat-bot-window animate-scale-in">

          <div className="chat-bot-header">
            <div className="chat-bot-header-info">
              <div className="chat-bot-avatar">
                <Sparkles size={16} />
              </div>
              <div>
                <h4 className="chat-bot-title">CodeXO AI</h4>
                <span className="chat-bot-status">Powered by Gemini</span>
              </div>
            </div>

            <div className="chat-bot-header-actions">
              <button
                type="button"
                className="chat-bot-icon-btn"
                onClick={handleReset}
                title="Clear Chat"
              >
                <RotateCcw size={14} />
              </button>
              <button
                type="button"
                className="chat-bot-icon-btn"
                onClick={() => setIsOpen(false)}
                title="Close"
              >
                <X size={15} />
              </button>
            </div>
          </div>

          <div className="chat-bot-body custom-scroll">
            {messages.map((msg, index) => (
              <div 
                key={index} 
                className={`chat-bot-msg-wrapper ${msg.role === 'user' ? 'user' : 'bot'}`}
              >
                <div className="chat-bot-msg animate-fade-in">
                  {msg.role === 'bot' ? (
                    <div className="markdown-content">
                      <ReactMarkdown 
                        remarkPlugins={[remarkGfm]}
                        components={{
                          a: ({ node, ...props }) => (
                            <a {...props} target="_blank" rel="noopener noreferrer" />
                          )
                        }}
                      >
                        {msg.text}
                      </ReactMarkdown>
                    </div>
                  ) : (
                    <p style={{ whiteSpace: 'pre-wrap', margin: 0 }}>{msg.text}</p>
                  )}
                </div>
              </div>
            ))}
            
            {isLoading && (
              <div className="chat-bot-msg-wrapper bot">
                <div className="chat-bot-msg typing-indicator">
                  <span></span><span></span><span></span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="chat-bot-footer" style={{ alignItems: 'flex-end' }}>
            <textarea
              className="chat-bot-input custom-scroll"
              placeholder="Ask anything ..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyPress}
              disabled={isLoading}
              rows={1}
              style={{
                resize: 'none',
                maxHeight: '100px',
                minHeight: '40px',
                paddingTop: '10px'
              }}
            />
            <button 
              className="chat-bot-send-btn" 
              onClick={handleSend}
              disabled={!input.trim() || isLoading}
              style={{ marginBottom: '4px' }}
            >
              <Send size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
