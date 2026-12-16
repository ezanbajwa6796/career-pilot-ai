import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import ReactMarkdown from 'react-markdown';
import {
  Bot,
  X,
  Send,
  Sparkles,
  Loader2,
  Trash2,
  Maximize2,
  MessageSquare,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { useCareer } from '../context/CareerContext';

export default function FloatingChatWidget() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { getChatContextPayload, latestAtsResult, targetRole, activeRoadmap } = useCareer();

  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [followups, setFollowups] = useState([
    'Review Summary',
    'Interview Questions',
    'What skills should I prioritize next?',
  ]);
  const [error, setError] = useState('');
  const bottomRef = useRef(null);

  useEffect(() => {
    if (!user || !open) return;
    let active = true;
    supabase
      .from('chat_history')
      .select('id, role, content, created_at')
      .eq('user_id', user.id)
      .eq('session_id', 'default')
      .order('created_at', { ascending: true })
      .limit(30)
      .then(({ data }) => {
        if (active && data && data.length > 0) {
          setMessages(data.map((m) => ({ role: m.role, content: m.content })));
        }
      });
    return () => {
      active = false;
    };
  }, [user, open]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open, loading]);

  const sendMessage = async (textOverride) => {
    const content = (textOverride ?? input).trim();
    if (!content || loading) return;

    setError('');
    const nextUserMsg = { role: 'user', content };
    setMessages((prev) => [...prev, nextUserMsg]);
    if (!textOverride) setInput('');
    setLoading(true);

    try {
      const res = await api.sendChatMessage({
        message: content,
        history: messages.slice(-10),
        context: getChatContextPayload(),
        session_id: 'default',
      });

      const assistantMsg = { role: 'assistant', content: res.reply };
      setMessages((prev) => [...prev, assistantMsg]);
      if (res.suggested_followups?.length) {
        setFollowups(res.suggested_followups);
      }

      if (user) {
        await supabase.from('chat_history').insert([
          { user_id: user.id, session_id: 'default', role: 'user', content },
          { user_id: user.id, session_id: 'default', role: 'assistant', content: res.reply },
        ]);
      }
    } catch (err) {
      setError(err.message || 'Unable to reach CareerPilot AI.');
    } finally {
      setLoading(false);
    }
  };

  const clearHistory = async () => {
    setMessages([]);
    if (user) {
      await supabase
        .from('chat_history')
        .delete()
        .eq('user_id', user.id)
        .eq('session_id', 'default');
    }
  };

  return (
    <div className="no-print fixed bottom-16 lg:bottom-5 right-5 z-40">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.97 }}
            transition={{ duration: 0.18 }}
            className="mb-3 w-[360px] sm:w-[410px] h-[520px] max-h-[75vh] rounded-xl bg-white border border-[#E2E8F0] shadow-card flex flex-col overflow-hidden"
          >
            <div className="px-4 py-3 bg-white border-b border-[#E2E8F0] text-[#111827] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#F0FDFA] text-[#0F766E] flex items-center justify-center">
                  <Bot className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-sm font-semibold flex items-center gap-1.5">
                    CareerPilot Copilot
                    <span className="w-1.5 h-1.5 rounded-full bg-[#D97706]" />
                  </div>
                  <div className="text-[11px] text-[#6B7280] truncate max-w-[200px]">
                    {targetRole
                      ? `Target: ${targetRole}`
                      : latestAtsResult
                      ? `ATS Score: ${latestAtsResult.overall_score}/100`
                      : 'Context-aware career advisor'}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => {
                    setOpen(false);
                    navigate('/chat');
                  }}
                  title="Open full view"
                  className="p-1.5 rounded-lg text-[#6B7280] hover:text-[#111827] hover:bg-[#F3F4F6] transition-colors"
                >
                  <Maximize2 className="w-4 h-4" />
                </button>
                <button
                  onClick={clearHistory}
                  title="Clear conversation"
                  className="p-1.5 rounded-lg text-[#6B7280] hover:text-rose-600 hover:bg-rose-50 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setOpen(false)}
                  className="p-1.5 rounded-lg text-[#6B7280] hover:text-[#111827] hover:bg-[#F3F4F6] transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="px-3.5 py-2 bg-[#F0FDFA]/70 border-b border-[#E2E8F0] flex items-center gap-2 overflow-x-auto text-[11px] text-[#0F766E] font-medium">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span className="shrink-0">Context:</span>
              <span className="px-2 py-0.5 rounded-full bg-white border border-[#E2E8F0] shrink-0 text-[#111827]">
                CV Synced
              </span>
              {latestAtsResult && (
                <span className="px-2 py-0.5 rounded-full bg-[#FEF3C7] border border-[#FDE68A] shrink-0 text-[#D97706]">
                  ATS {latestAtsResult.overall_score}%
                </span>
              )}
              {activeRoadmap?.missing_skills?.length > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-white border border-[#E2E8F0] shrink-0 text-[#4B5563]">
                  {activeRoadmap.missing_skills.length} Gaps
                </span>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F7F9F8]">
              {messages.length === 0 && (
                <div className="text-center py-6 px-3">
                  <div className="w-10 h-10 rounded-xl bg-[#F0FDFA] text-[#0F766E] flex items-center justify-center mx-auto mb-3">
                    <MessageSquare className="w-5 h-5" />
                  </div>
                  <h4 className="text-sm font-semibold text-[#111827]">Ask anything about your career</h4>
                  <p className="text-xs text-[#6B7280] mt-1 leading-relaxed">
                    Your active CV, ATS score, and skill gaps are injected automatically.
                  </p>
                </div>
              )}

              {messages.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[85%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-[#0F766E] text-white font-medium rounded-br-sm'
                        : 'bg-white border border-[#E2E8F0] text-[#111827] rounded-bl-sm prose prose-xs max-w-none'
                    }`}
                  >
                    {msg.role === 'assistant' ? (
                      <ReactMarkdown>{msg.content}</ReactMarkdown>
                    ) : (
                      msg.content
                    )}
                  </div>
                </div>
              ))}

              {loading && (
                <div className="flex justify-start">
                  <div className="bg-white border border-[#E2E8F0] rounded-xl rounded-bl-sm px-3.5 py-2.5 flex items-center gap-2 text-xs text-[#4B5563]">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0F766E]" />
                    Analyzing your career context...
                  </div>
                </div>
              )}

              {error && (
                <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                  {error}
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            {followups.length > 0 && !loading && (
              <div className="px-3 py-2 bg-white border-t border-[#E2E8F0] flex gap-1.5 overflow-x-auto">
                {followups.map((q, idx) => (
                  <button
                    key={idx}
                    onClick={() => sendMessage(q)}
                    className="shrink-0 text-[11px] px-2.5 py-1 rounded-full bg-[#F3F4F6] hover:bg-[#F0FDFA] text-[#4B5563] hover:text-[#0F766E] transition-colors"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
              className="p-3 bg-white border-t border-[#E2E8F0] flex items-center gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about CV bullets, jobs, interviews..."
                className="flex-1 text-xs px-3 py-2 rounded-lg bg-[#F7F9F8] border border-[#E2E8F0] text-[#111827] placeholder:text-[#6B7280] focus:bg-white focus:outline-none focus:border-[#0F766E]"
              />
              <button
                type="submit"
                disabled={!input.trim() || loading}
                className="p-2 rounded-lg bg-[#0F766E] hover:bg-[#115E59] text-white disabled:opacity-50 transition-colors"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 pl-3.5 pr-4 py-2.5 rounded-full bg-[#0F766E] hover:bg-[#115E59] text-white shadow-card transition-colors"
      >
        <Bot className="w-4 h-4" />
        <span className="text-xs font-semibold">AI Copilot</span>
      </button>
    </div>
  );
}
