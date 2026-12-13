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
    <div className="no-print fixed bottom-5 right-5 z-50">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            className="mb-3 w-[380px] sm:w-[430px] h-[560px] max-h-[80vh] rounded-2xl bg-[#111827]/95 backdrop-blur-2xl border border-white/15 shadow-2xl shadow-black/70 flex flex-col overflow-hidden"
          >
            <div className="px-4 py-3.5 bg-gradient-to-r from-[#090D16] via-[#0F1F24] to-[#090D16] border-b border-white/10 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center">
                  <Bot className="w-4 h-4 text-emerald-300" />
                </div>
                <div>
                  <div className="text-sm font-semibold flex items-center gap-1.5">
                    CareerPilot Copilot
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  </div>
                  <div className="text-[11px] text-slate-400 truncate max-w-[210px]">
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
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
                >
                  <Maximize2 className="w-4 h-4" />
                </button>
                <button
                  onClick={clearHistory}
                  title="Clear conversation"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-300 hover:bg-white/10 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="px-3.5 py-2 bg-emerald-500/10 border-b border-white/10 flex items-center gap-2 overflow-x-auto text-[11px] text-emerald-300 font-medium">
              <Sparkles className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
              <span className="shrink-0">Context:</span>
              <span className="px-2 py-0.5 rounded-full bg-white/5 border border-white/10 shrink-0 text-slate-200">
                CV Synced
              </span>
              {latestAtsResult && (
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/25 shrink-0 text-emerald-300">
                  ATS {latestAtsResult.overall_score}/100
                </span>
              )}
              {activeRoadmap?.missing_skills?.length > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-500/25 shrink-0 text-cyan-300">
                  {activeRoadmap.missing_skills.length} Gaps
                </span>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#090D16]/85">
              {messages.length === 0 && (
                <div className="text-center py-6 px-3">
                  <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 border border-emerald-400/25 text-emerald-300 flex items-center justify-center mx-auto mb-3">
                    <MessageSquare className="w-5 h-5" />
                  </div>
                  <h4 className="text-sm font-semibold text-white">Ask anything about your career</h4>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                    Your active CV, ATS score, and skill gaps are injected automatically for personalized answers.
                  </p>
                </div>
              )}

              {messages.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 font-medium rounded-br-sm shadow-md'
                        : 'bg-[#111827] border border-white/10 text-slate-200 rounded-bl-sm prose prose-invert prose-xs max-w-none'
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
                  <div className="bg-[#111827] border border-white/10 rounded-2xl rounded-bl-sm px-3.5 py-2.5 flex items-center gap-2 text-xs text-slate-300">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-400" />
                    Analyzing your career context...
                  </div>
                </div>
              )}

              {error && (
                <div className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-xl px-3 py-2">
                  {error}
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            {followups.length > 0 && !loading && (
              <div className="px-3 py-2 bg-[#111827] border-t border-white/10 flex gap-1.5 overflow-x-auto">
                {followups.map((q, idx) => (
                  <button
                    key={idx}
                    onClick={() => sendMessage(q)}
                    className="shrink-0 text-[11px] px-2.5 py-1 rounded-full bg-white/[0.04] hover:bg-emerald-500/15 text-slate-300 hover:text-emerald-200 border border-white/10 transition-colors"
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
              className="p-3 bg-[#111827] border-t border-white/10 flex items-center gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about CV bullets, jobs, interviews..."
                className="flex-1 text-xs px-3.5 py-2.5 rounded-xl bg-[#090D16] border border-white/10 text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
              />
              <button
                type="submit"
                disabled={!input.trim() || loading}
                className="p-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 disabled:opacity-50 transition-colors"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <button
        onClick={() => setOpen((o) => !o)}
        className="group flex items-center gap-2.5 pl-4 pr-5 py-3 rounded-full bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 shadow-xl shadow-emerald-500/25 border border-emerald-300/30 transition-all hover:scale-[1.03] active:scale-[0.98]"
      >
        <div className="relative">
          <Bot className="w-5 h-5" />
          <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-white ring-2 ring-emerald-500" />
        </div>
        <span className="text-sm font-bold">AI Copilot</span>
      </button>
    </div>
  );
}
