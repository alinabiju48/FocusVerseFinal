
import React, { useState, useRef, useEffect } from 'react';
import { User, ChatMessage } from '../types';
import { getStudyAssistance } from '../services/geminiService';

interface ChatProps {
  currentUser: User;
  courseContext?: string;
}

const Chat: React.FC<ChatProps> = ({ currentUser, courseContext }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    const newUserMsg: ChatMessage = {
      id: Date.now().toString(),
      sender: currentUser,
      text: inputText,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, newUserMsg]);
    const prompt = inputText;
    setInputText('');

    // Check if user is addressing the AI
    if (prompt.toLowerCase().includes('ai') || prompt.toLowerCase().includes('help') || prompt.startsWith('/')) {
      setIsTyping(true);
      const aiResponse = await getStudyAssistance(prompt, courseContext);
      
      const aiMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        sender: { id: 'ai', name: 'Study Assistant', avatar: '✨' },
        text: aiResponse || '...',
        timestamp: new Date(),
        isAi: true
      };
      
      setIsTyping(false);
      setMessages(prev => [...prev, aiMsg]);
    }
  };

  return (
    <div className="glass-dark rounded-2xl flex flex-col h-full overflow-hidden shadow-2xl">
      <div className="p-4 border-b border-white/10 flex items-center justify-between">
        <h3 className="text-white font-semibold flex items-center gap-2">
          <svg className="w-5 h-5 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
          </svg>
          Study Chat
        </h3>
        <span className="text-[10px] bg-indigo-500/20 text-indigo-300 px-2 py-0.5 rounded-full uppercase font-bold tracking-tighter">
          AI Assistant Active
        </span>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && (
          <div className="text-center py-10 text-white/40 text-sm">
            <p>Start a conversation or ask the AI assistant for help.</p>
            <p className="mt-2 italic">Try: "What is Active Recall?"</p>
          </div>
        )}
        {messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.sender.id === currentUser.id ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[85%] rounded-2xl p-3 text-sm ${
              msg.sender.id === currentUser.id 
                ? 'bg-indigo-600 text-white rounded-tr-none' 
                : msg.isAi 
                  ? 'bg-purple-600/30 text-purple-100 border border-purple-500/30 rounded-tl-none' 
                  : 'bg-white/10 text-white rounded-tl-none'
            }`}>
              <div className="flex items-center gap-2 mb-1">
                <span className="font-bold text-[10px] uppercase opacity-70">{msg.sender.name}</span>
                <span className="text-[10px] opacity-40">{msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
              </div>
              <p className="leading-relaxed">{msg.text}</p>
            </div>
          </div>
        ))}
        {isTyping && (
          <div className="flex justify-start">
            <div className="bg-purple-600/30 rounded-2xl p-3 rounded-tl-none animate-pulse">
              <div className="flex gap-1">
                <div className="w-1.5 h-1.5 bg-purple-400 rounded-full animate-bounce" />
                <div className="w-1.5 h-1.5 bg-purple-400 rounded-full animate-bounce [animation-delay:0.2s]" />
                <div className="w-1.5 h-1.5 bg-purple-400 rounded-full animate-bounce [animation-delay:0.4s]" />
              </div>
            </div>
          </div>
        )}
      </div>

      <form onSubmit={handleSendMessage} className="p-4 bg-black/20 border-t border-white/10">
        <div className="relative">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Type a message or ask AI..."
            className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50 pr-12 transition-all"
          />
          <button
            type="submit"
            disabled={!inputText.trim()}
            className="absolute right-2 top-1.5 p-1.5 bg-indigo-500 text-white rounded-lg hover:bg-indigo-400 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </button>
        </div>
      </form>
    </div>
  );
};

export default Chat;
