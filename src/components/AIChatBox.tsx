import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  MessageSquare, 
  X, 
  Send, 
  Sparkles, 
  Bot, 
  User, 
  Loader2, 
  CornerDownLeft, 
  Copy, 
  Check,
  Minimize2,
  Maximize2,
  ThumbsUp,
  ThumbsDown,
  Volume2,
  VolumeX,
  Trash2,
  RotateCcw,
  Sparkle
} from "lucide-react";
import { Dataset } from "../types";

interface Message {
  role: "user" | "model" | "system";
  text: string;
  timestamp: string;
}

interface AIChatBoxProps {
  dataset: Dataset | null;
  activeFilters?: Record<string, any>;
  isInline?: boolean;
}

export default function AIChatBox({ dataset, activeFilters = {}, isInline = false }: AIChatBoxProps) {
  const [isOpen, setIsOpen] = useState(isInline || false);
  const [isMaximized, setIsMaximized] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "system",
      text: "Hello! I am Yash, your AI Assistant. Ask me anything about your loaded dataset, find specific correlations, request SQL queries, or ask how to optimize your dashboard visualizations. How can I help you today?",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [feedbacks, setFeedbacks] = useState<Record<number, "up" | "down">>({});
  const [speakingIndex, setSpeakingIndex] = useState<number | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  // Handle Speech cleanup on unmount
  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleSpeak = (text: string, index: number) => {
    if (typeof window === "undefined" || !window.speechSynthesis) return;

    if (speakingIndex === index) {
      window.speechSynthesis.cancel();
      setSpeakingIndex(null);
      return;
    }

    window.speechSynthesis.cancel();
    
    // Clean text of markdown stars and code blocks for clearer narration
    const cleanText = text
      .replace(/\*\*([\s\S]*?)\*\*/g, "$1")
      .replace(/`([\s\S]*?)`/g, "$1")
      .replace(/```[\s\S]*?```/g, "[Code segment omitted]");

    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.onend = () => {
      setSpeakingIndex(null);
    };
    utterance.onerror = () => {
      setSpeakingIndex(null);
    };

    setSpeakingIndex(index);
    window.speechSynthesis.speak(utterance);
  };

  const handleFeedback = (index: number, type: "up" | "down") => {
    setFeedbacks(prev => ({
      ...prev,
      [index]: prev[index] === type ? undefined : type as any
    }));
  };

  const handleClearHistory = () => {
    if (window.confirm("Do you want to reset your conversation with Yash?")) {
      setMessages([
        {
          role: "system",
          text: "Hello! I am Yash, your AI Assistant. Ask me anything about your loaded dataset, find specific correlations, request SQL queries, or ask how to optimize your dashboard visualizations. How can I help you today?",
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
      setFeedbacks({});
      if (typeof window !== "undefined" && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
      setSpeakingIndex(null);
    }
  };

  const handleSendMessage = async (customText?: string) => {
    const textToSend = customText || input;
    if (!textToSend.trim() || isLoading) return;

    if (!customText) {
      setInput("");
    }

    const newUserMessage: Message = {
      role: "user",
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages((prev) => [...prev, newUserMessage]);
    setIsLoading(true);

    try {
      // Prepare compact representation of dataset for context
      const datasetContext = dataset ? {
        datasetName: dataset.name,
        rowCount: dataset.rows.length,
        columns: dataset.columns.map(c => ({
          name: c.name,
          type: c.type,
          stats: {
            min: c.stats?.min,
            max: c.stats?.max,
            mean: c.stats?.mean,
            uniqueCount: c.stats?.uniqueCount,
          }
        })),
        sampleRows: dataset.rows.slice(0, 15),
        activeFilters
      } : null;

      // Filter out system messages for history transfer
      const chatHistory = messages
        .filter(m => m.role !== "system")
        .map(m => ({
          role: m.role,
          text: m.text
        }));

      // Append current message to history context
      chatHistory.push({ role: "user", text: textToSend });

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: chatHistory,
          ...datasetContext
        }),
      });

      if (!response.ok) {
        throw new Error("Chat server returned an error.");
      }

      const data = await response.json();
      
      const newBotMessage: Message = {
        role: "model",
        text: data.reply || "I apologize, but I could not compute a proper response.",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      setMessages((prev) => [...prev, newBotMessage]);
    } catch (err: any) {
      console.error(err);
      setMessages((prev) => [
        ...prev,
        {
          role: "model",
          text: "⚠️ Offline Assistant: It appears the Gemini server is currently busy or the API key is not fully configured. I am standing by offline. Once your key is connected via Settings, I will analyze full SQL and structural queries!",
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 1500);
  };

  // Render inline styles (**bold**, `inline code`)
  const renderInlineStyles = (line: string, isBot: boolean) => {
    const boldCodeRegex = /(\*\*.*?\*\*|`.*?`)/g;
    const parts = line.split(boldCodeRegex);
    
    return parts.map((part, idx) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return (
          <strong 
            key={idx} 
            className={isBot ? "font-bold text-slate-950" : "font-extrabold text-white"}
          >
            {part.slice(2, -2)}
          </strong>
        );
      }
      if (part.startsWith("`") && part.endsWith("`")) {
        return (
          <code 
            key={idx} 
            className={
              isBot 
                ? "bg-slate-100 text-slate-800 font-semibold px-1 py-0.5 rounded font-mono text-[10px] border border-slate-200" 
                : "bg-indigo-700 text-indigo-100 font-semibold px-1 py-0.5 rounded font-mono text-[10px] border border-indigo-500"
            }
          >
            {part.slice(1, -1)}
          </code>
        );
      }
      return part;
    });
  };

  // Custom Formatted Rich Text parser for standard message strings
  const renderMessageText = (text: string, isBot: boolean) => {
    if (!text) return null;
    
    const codeBlockRegex = /```([\s\S]*?)```/g;
    const parts = [];
    let lastIndex = 0;
    let match;
    
    while ((match = codeBlockRegex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        parts.push({ type: "text", content: text.substring(lastIndex, match.index) });
      }
      parts.push({ type: "code-block", content: match[1] });
      lastIndex = codeBlockRegex.lastIndex;
    }
    
    if (lastIndex < text.length) {
      parts.push({ type: "text", content: text.substring(lastIndex) });
    }
    
    return parts.map((part, index) => {
      if (part.type === "code-block") {
        const lines = part.content.trim().split("\n");
        let lang = "code";
        let code = part.content;
        if (lines[0] && lines[0].length < 15 && !lines[0].includes(" ") && !lines[0].includes("=")) {
          lang = lines[0];
          code = lines.slice(1).join("\n");
        }
        return (
          <div key={index} className="my-2 bg-slate-900 text-slate-100 rounded-lg overflow-hidden font-mono text-[11px] border border-slate-800 shadow-sm relative group/code">
            <div className="bg-slate-800 px-3 py-1.5 text-[9px] text-slate-400 flex justify-between items-center border-b border-slate-750">
              <span className="uppercase font-semibold tracking-wider text-indigo-300">{lang}</span>
              <button
                onClick={() => navigator.clipboard.writeText(code)}
                className="hover:text-white transition-colors flex items-center gap-1 cursor-pointer"
              >
                <Copy className="w-2.5 h-2.5" />
                <span>Copy Code</span>
              </button>
            </div>
            <pre className="p-3 overflow-x-auto whitespace-pre leading-normal">{code}</pre>
          </div>
        );
      }
      
      const textLines = part.content.split("\n");
      return textLines.map((line, lineIdx) => {
        // Headers parsing (e.g. ### Header)
        const headerMatch = line.match(/^(#{1,6})\s+(.*)/);
        if (headerMatch) {
          const level = headerMatch[1].length;
          const content = headerMatch[2];
          const styledContent = renderInlineStyles(content, isBot);
          
          if (level === 1) {
            return (
              <h1 
                key={`${index}-${lineIdx}`} 
                className={`text-sm font-bold mt-3 mb-1.5 ${isBot ? "text-slate-900" : "text-white"}`}
              >
                {styledContent}
              </h1>
            );
          } else if (level === 2) {
            return (
              <h2 
                key={`${index}-${lineIdx}`} 
                className={`text-xs font-bold mt-2.5 mb-1.5 ${isBot ? "text-slate-900" : "text-white"}`}
              >
                {styledContent}
              </h2>
            );
          } else {
            return (
              <h3 
                key={`${index}-${lineIdx}`} 
                className={`text-xs font-semibold mt-2 mb-1 ${isBot ? "text-slate-800" : "text-indigo-100"}`}
              >
                {styledContent}
              </h3>
            );
          }
        }

        // Bullet list points
        const bulletMatch = line.match(/^(\s*)[-*+•]\s+(.*)/);
        if (bulletMatch) {
          return (
            <div key={`${index}-${lineIdx}`} className="flex items-start gap-2 my-1 pl-1">
              <span className={`mt-1 select-none text-xs font-semibold ${isBot ? "text-indigo-500" : "text-indigo-200"}`}>•</span>
              <span className={`flex-1 ${isBot ? "text-slate-700" : "text-white/95"}`}>
                {renderInlineStyles(bulletMatch[2], isBot)}
              </span>
            </div>
          );
        }

        // Numbered list points
        const numMatch = line.match(/^(\s*)(\d+)\.\s+(.*)/);
        if (numMatch) {
          return (
            <div key={`${index}-${lineIdx}`} className="flex items-start gap-1.5 my-1 pl-1">
              <span className={`font-mono text-[10px] font-bold mt-0.5 select-none ${isBot ? "text-indigo-650" : "text-indigo-200"}`}>
                {numMatch[2]}.
              </span>
              <span className={`flex-1 ${isBot ? "text-slate-700" : "text-white/95"}`}>
                {renderInlineStyles(numMatch[3], isBot)}
              </span>
            </div>
          );
        }

        // Horizontal rule
        if (line.trim() === "---") {
          return (
            <hr 
              key={`${index}-${lineIdx}`} 
              className={`my-2.5 border-t ${isBot ? "border-slate-200" : "border-white/20"}`} 
            />
          );
        }
        
        // Blank line handling
        if (line.trim() === "") {
          return <div key={`${index}-${lineIdx}`} className="h-1.5" />;
        }

        // Standard text line
        return (
          <p 
            key={`${index}-${lineIdx}`} 
            className={`min-h-[1.2em] my-1 leading-relaxed ${isBot ? "text-slate-700" : "text-white/95"}`}
          >
            {renderInlineStyles(line, isBot)}
          </p>
        );
      });
    });
  };

  const quickChips = [
    { label: "📊 Describe Trends", query: "Can you summarize the major trends, columns, and correlations in this dataset?" },
    { label: "⚠️ Find Outliers", query: "Identify any extreme values, unusual metrics, or statistical outliers in the data." },
    { label: "💡 SQL Query help", query: "Provide standard PostgreSQL queries to extract the highest performing categories from this table." },
    { label: "📉 Forecasting", query: "Which parameters in this dataset would be best for predictive time-series forecasting?" }
  ];

  const generalChips = [
    { label: "💡 What can you do?", query: "What are your capabilities as a BI AI analyst and how do I use this dashboard?" },
    { label: "📂 How to import data?", query: "How do I upload or select a project/dataset to view the charts?" },
    { label: "🛠️ System Features", query: "Tell me about the Anomaly Detection and Predictive Forecasting models in this dashboard." }
  ];

  const chipsToRender = dataset ? quickChips : generalChips;

  return (
    <>
      {/* Floating Chat Trigger Bubble */}
      {!isInline && (
        <div className="fixed bottom-6 right-6 z-50 print:hidden">
          <motion.button
            onClick={() => setIsOpen(!isOpen)}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="flex items-center gap-2 px-4 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-full shadow-lg border border-indigo-500/20 cursor-pointer text-sm font-semibold transition-all duration-300"
            id="ai-chat-trigger"
          >
            <div className="relative">
              <MessageSquare className="w-5 h-5" />
              <span className="absolute -top-1 -right-1 w-2 h-2 bg-emerald-400 rounded-full animate-ping"></span>
            </div>
            <span>AI Analyst</span>
          </motion.button>
        </div>
      )}

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={isInline ? { opacity: 0, y: 15 } : { opacity: 0, y: 30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={isInline ? { opacity: 0, y: 15 } : { opacity: 0, y: 30, scale: 0.95 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className={isInline 
              ? "w-full h-[600px] bg-white border border-slate-200 rounded-2xl shadow-sm flex flex-col overflow-hidden relative"
              : `fixed bottom-24 right-6 z-50 bg-white border border-slate-200 rounded-2xl shadow-2xl flex flex-col overflow-hidden print:hidden transition-all duration-300 ${
                  isMaximized 
                    ? "w-[calc(100vw-3rem)] h-[calc(100vh-10rem)] md:w-[650px] md:h-[680px]" 
                    : "w-[calc(100vw-3rem)] h-[500px] sm:w-[420px] sm:h-[550px]"
                }`
            }
            id="ai-chat-container"
          >
            {/* Header */}
            <div className="px-5 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between shadow-3xs relative z-10">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-indigo-50 border border-indigo-100 text-indigo-600 rounded-lg relative">
                  <Sparkles className="w-4 h-4 animate-pulse" />
                  <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-emerald-500 rounded-full border border-white"></span>
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-slate-800 font-display flex items-center gap-1.5">
                    Yash AI Assistant
                    <span className="inline-flex items-center px-1.5 py-0.25 rounded-full text-[8px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                      Live
                    </span>
                  </h4>
                  <p className="text-[9px] text-slate-500">
                    {dataset ? `Connected to ${dataset.name}` : "Online Assistance"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                {/* Reset Conversation */}
                <button
                  onClick={handleClearHistory}
                  title="Reset conversation"
                  className="p-1.5 hover:bg-slate-100 rounded text-slate-500 hover:text-indigo-600 transition-colors cursor-pointer flex items-center justify-center"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>

                {!isInline && (
                  <button
                    onClick={() => setIsMaximized(!isMaximized)}
                    className="p-1.5 hover:bg-slate-100 rounded text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
                    title={isMaximized ? "Minimize" : "Maximize"}
                  >
                    {isMaximized ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                  </button>
                )}
                {!isInline && (
                  <button
                    onClick={() => setIsOpen(false)}
                    className="p-1.5 hover:bg-slate-100 rounded text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Chat Body */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4.5 scrollbar-thin scrollbar-thumb-slate-200">
              {messages.map((m, idx) => {
                const isBot = m.role === "model" || m.role === "system";
                const isSystemMessage = m.role === "system";
                const activeFeedback = feedbacks[idx];
                const isSpeaking = speakingIndex === idx;

                return (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, x: isBot ? -12 : 12, y: 5 }}
                    animate={{ opacity: 1, x: 0, y: 0 }}
                    transition={{ duration: 0.28, ease: "easeOut" }}
                    className={`flex gap-2.5 max-w-[85%] ${isBot ? "self-start mr-auto" : "self-end ml-auto flex-row-reverse"}`}
                  >
                    {/* Avatar */}
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 border shadow-2xs transition-all duration-300 ${
                      isBot 
                        ? isSpeaking 
                          ? "bg-emerald-50 border-emerald-200 text-emerald-600 ring-4 ring-emerald-50"
                          : "bg-indigo-50 border-indigo-100 text-indigo-600" 
                        : "bg-slate-50 border-slate-200 text-slate-600"
                    }`}>
                      {isBot ? (
                        isSpeaking ? (
                          <div className="flex gap-0.5 items-end justify-center h-2.5">
                            <span className="w-0.5 bg-emerald-500 rounded-xs animate-[bounce_0.6s_infinite_0ms]"></span>
                            <span className="w-0.5 bg-emerald-500 rounded-xs animate-[bounce_0.6s_infinite_150ms] h-3"></span>
                            <span className="w-0.5 bg-emerald-500 rounded-xs animate-[bounce_0.6s_infinite_300ms]"></span>
                          </div>
                        ) : (
                          <Bot className="w-4 h-4" />
                        )
                      ) : (
                        <User className="w-4 h-4" />
                      )}
                    </div>

                    {/* Bubble Content */}
                    <div className="space-y-1.5 flex-1 min-w-0">
                      <div className={`p-3.5 rounded-2xl text-xs leading-relaxed font-sans relative group select-text transition-all ${
                        isBot 
                          ? "bg-slate-50 border border-slate-200 rounded-tl-sm text-slate-800" 
                          : "bg-indigo-600 text-white rounded-tr-sm shadow-xs"
                      }`}>
                        
                        {/* Render parsed elements */}
                        <div className="space-y-1">{renderMessageText(m.text, isBot)}</div>

                        {/* Interactive action toolbar on bottom hover/active for bot replies */}
                        {isBot && !isSystemMessage && (
                          <div className="flex items-center gap-1 mt-2.5 pt-2 border-t border-slate-200/50 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity duration-300">
                            {/* Copy text */}
                            <button
                              onClick={() => copyToClipboard(m.text, idx)}
                              className="px-2 py-1 bg-white hover:bg-slate-100 text-[10px] text-slate-500 hover:text-slate-800 border border-slate-200 rounded-md transition-colors flex items-center gap-1.5 cursor-pointer shadow-3xs"
                            >
                              {copiedIndex === idx ? (
                                <>
                                  <Check className="w-3 h-3 text-emerald-600" />
                                  <span className="text-emerald-700 font-semibold">Copied!</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3 h-3" />
                                  <span>Copy</span>
                                </>
                              )}
                            </button>

                            {/* Narration voice */}
                            <button
                              onClick={() => handleSpeak(m.text, idx)}
                              className={`px-2 py-1 border rounded-md transition-colors flex items-center gap-1.5 cursor-pointer shadow-3xs text-[10px] ${
                                isSpeaking 
                                  ? "bg-emerald-50 border-emerald-200 text-emerald-700 font-semibold"
                                  : "bg-white hover:bg-slate-100 text-slate-500 hover:text-slate-800 border-slate-200"
                              }`}
                              title={isSpeaking ? "Stop Narration" : "Listen Response"}
                            >
                              {isSpeaking ? (
                                <>
                                  <VolumeX className="w-3 h-3" />
                                  <span>Mute</span>
                                </>
                              ) : (
                                <>
                                  <Volume2 className="w-3 h-3" />
                                  <span>Listen</span>
                                </>
                              )}
                            </button>

                            {/* Divider spacer */}
                            <div className="flex-1"></div>

                            {/* Thumbs ratings */}
                            <div className="flex items-center gap-0.5">
                              <button
                                onClick={() => handleFeedback(idx, "up")}
                                className={`p-1 border rounded-md transition-all cursor-pointer ${
                                  activeFeedback === "up"
                                    ? "bg-indigo-50 border-indigo-200 text-indigo-600 scale-105"
                                    : "bg-white hover:bg-slate-100 border-slate-200 text-slate-400 hover:text-slate-600"
                                }`}
                                title="Helpful reply"
                              >
                                <ThumbsUp className="w-2.5 h-2.5" />
                              </button>
                              <button
                                onClick={() => handleFeedback(idx, "down")}
                                className={`p-1 border rounded-md transition-all cursor-pointer ${
                                  activeFeedback === "down"
                                    ? "bg-rose-50 border-rose-250 text-rose-600 scale-105"
                                    : "bg-white hover:bg-slate-100 border-slate-200 text-slate-400 hover:text-rose-500"
                                }`}
                                title="Not helpful"
                              >
                                <ThumbsDown className="w-2.5 h-2.5" />
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                      
                      <div className="flex items-center gap-2 px-1 text-[9px] text-slate-400 font-mono">
                        <span>{m.timestamp}</span>
                        {isBot && isSystemMessage && (
                          <span className="text-indigo-400">• System Announcement</span>
                        )}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
              
              {isLoading && (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex gap-2.5 max-w-[85%] mr-auto"
                >
                  <div className="w-8 h-8 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center animate-pulse">
                    <Sparkle className="w-4 h-4 animate-spin" />
                  </div>
                  <div className="p-3.5 bg-slate-50 border border-slate-150 rounded-2xl rounded-tl-sm flex flex-col gap-2 text-xs text-slate-500 font-sans shadow-3xs">
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-600 font-medium">
                      <div className="flex gap-1 items-center">
                        <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                        <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                        <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce"></span>
                      </div>
                      <span>Yash is digesting your parameters...</span>
                    </div>
                  </div>
                </motion.div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Quick Prompts Panel */}
            <div className="px-4 py-2.5 border-t border-slate-150 bg-slate-50/50">
              <div className="flex flex-wrap gap-1.5 max-h-[80px] overflow-y-auto scrollbar-none">
                {chipsToRender.map((chip, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSendMessage(chip.query)}
                    disabled={isLoading}
                    className="text-[10px] bg-white hover:bg-indigo-50 border border-slate-200 hover:border-indigo-250 rounded-lg px-2.5 py-1.25 transition-all duration-200 cursor-pointer text-slate-650 hover:text-indigo-700 shadow-3xs hover:shadow-2xs disabled:opacity-45"
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Input Footer */}
            <div className="p-4 border-t border-slate-200 bg-slate-50 flex gap-2">
              <div className="flex-1 relative">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
                  placeholder="Ask about your data, BI concepts, or general questions..."
                  disabled={isLoading}
                  className="w-full bg-white hover:bg-slate-50/50 border border-slate-200 focus:border-indigo-500 focus:outline-hidden text-xs text-slate-800 pl-3.5 pr-12 py-3 rounded-xl placeholder-slate-400 transition-all focus:ring-1 focus:ring-indigo-100"
                />
                <div className="absolute right-3.5 top-3.5 flex items-center gap-1 text-[9px] font-mono text-slate-400 pointer-events-none hidden sm:flex">
                  <span>Enter</span>
                  <CornerDownLeft className="w-2.5 h-2.5" />
                </div>
              </div>
              <button
                onClick={() => handleSendMessage()}
                disabled={isLoading || !input.trim()}
                className="p-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-100 disabled:text-slate-300 border border-slate-200 text-white rounded-xl transition-all shadow-sm hover:shadow-md cursor-pointer flex items-center justify-center shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
