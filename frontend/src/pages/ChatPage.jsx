import { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import {
  Bot,
  Send,
  Sparkles,
  Trash2,
  Loader2,
  FileText,
  Target,
  AlertTriangle,
  Briefcase,
} from 'lucide-react';
import { api } from '../lib/api';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { useCareer } from '../context/CareerContext';

export default function ChatPage() {
  const { user } = useAuth();
  const {
    cvData,
    resumeTitle,
    latestAtsResult,
    activeRoadmap,
    targetRole,
    getChatContextPayload,
  } = useCareer();

  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [followups, setFollowups] = useState([
    'Rewrite my professional summary for maximum ATS impact',
    'Which roles should I target based on my CV right now?',
    'Run a mock technical & behavioral interview for my target role',
    'What is the fastest way to close my top missing skills?',
  ]);
  const [error, setError] = useState('');
  const bottomRef = useRef(null);

  useEffect(() => {
    if (!user) return;
    supabase
      .from('chat_history')
      .select('role, content')
      .eq('user_id', user.id)
      .eq('session_id', 'default')
      .order('created_at', { ascending: true })
      .limit(50)
      .then(({ data }) => {
        if (data?.length) {
          setMessages(data);
        }
      });
  }, [user]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const sendMessage = async (textOverride) => {
    const content = (textOverride ?? input).trim();
    if (!content || loading) return;

    setError('');
    const userMsg = { role: 'user', content };
    setMessages((prev) => [...prev, userMsg]);
    if (!textOverride) setInput('');
    setLoading(true);

    try {
      const res = await api.sendChatMessage({
        message: content,
        history: messages.slice(-12),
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
      setError(err.message || 'Unable to get response from CareerPilot AI.');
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
    <div className="w-full max-w-none grid grid-cols-1 lg:grid-cols-12 gap-6 h-[calc(100vh-8.5rem)]">
      {/* Main Chat Panel */}
      <div className="lg:col-span-8 min-w-0 rounded-2xl bg-[#111827]/75 backdrop-blur-xl border border-white/10 flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between bg-[#090D16]/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-500 text-slate-950 flex items-center justify-center shadow-lg shadow-emerald-500/20">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-display text-base font-bold text-white">
                CareerPilot AI Copilot
              </h1>
              <p className="text-xs text-slate-400">
                Context-aware career, CV &amp; interview advisor powered by Groq
              </p>
            </div>
          </div>

          <button
            onClick={clearHistory}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-white/10 bg-white/[0.04] text-xs font-semibold text-slate-300 hover:text-rose-300 hover:border-rose-500/30 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear Chat
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-[#090D16]/50">
          {messages.length === 0 && (
            <div className="max-w-lg mx-auto text-center py-10">
              <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 border border-emerald-400/25 text-emerald-300 flex items-center justify-center mx-auto mb-4">
                <Sparkles className="w-7 h-7" />
              </div>
              <h2 className="font-display text-lg font-bold text-white">
                Your Personalized Career Strategist
              </h2>
              <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                Every message automatically receives your active CV, latest ATS audit score, missing skills, and target job role so advice is tailored specifically to you.
              </p>
              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-left">
                {followups.map((prompt, i) => (
                  <button
                    key={i}
                    onClick={() => sendMessage(prompt)}
                    className="p-3 rounded-xl bg-[#111827] border border-white/10 hover:border-emerald-400/50 hover:bg-emerald-500/10 text-xs font-medium text-slate-200 transition-all"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg, i) => (
            <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 font-medium rounded-br-sm shadow-md'
                    : 'bg-[#111827] border border-white/10 text-slate-200 rounded-bl-sm prose prose-invert prose-sm max-w-none'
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
              <div className="bg-[#111827] border border-white/10 rounded-2xl px-4 py-3 flex items-center gap-2 text-xs text-slate-300">
                <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
                Thinking with your CV &amp; ATS context...
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-4 py-2.5 text-xs text-rose-300">
              {error}
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {messages.length > 0 && followups.length > 0 && !loading && (
          <div className="px-4 py-2 border-t border-white/10 bg-[#111827] flex gap-2 overflow-x-auto">
            {followups.map((q, idx) => (
              <button
                key={idx}
                onClick={() => sendMessage(q)}
                className="shrink-0 px-3 py-1.5 rounded-full bg-white/[0.04] hover:bg-emerald-500/15 border border-white/10 text-xs font-medium text-slate-300 hover:text-emerald-200 transition-colors"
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
          className="p-4 border-t border-white/10 bg-[#111827] flex items-center gap-3"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask for CV bullet rewrites, interview prep, salary tips, or job strategy..."
            className="flex-1 px-4 py-3 rounded-xl border border-white/10 bg-[#090D16] text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
          />
          <button
            type="submit"
            disabled={!input.trim() || loading}
            className="px-5 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 text-sm font-bold flex items-center gap-2 disabled:opacity-50 transition-all shadow-lg shadow-emerald-500/20"
          >
            <Send className="w-4 h-4" />
            Send
          </button>
        </form>
      </div>

      {/* Right Context Injection Inspector */}
      <div className="lg:col-span-4 rounded-2xl bg-[#111827]/75 backdrop-blur-xl border border-white/10 p-5 space-y-4 overflow-y-auto">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-400">
          <Sparkles className="w-4 h-4" />
          Live Injected Context
        </div>
        <p className="text-xs text-slate-400 leading-relaxed">
          The chatbot automatically receives these signals on every turn:
        </p>

        <div className="space-y-3">
          <div className="rounded-xl bg-[#090D16] border border-white/10 p-3.5">
            <div className="flex items-center gap-2 text-xs font-bold text-white">
              <FileText className="w-3.5 h-3.5 text-emerald-400" />
              Active CV
            </div>
            <div className="text-xs text-slate-300 mt-1">
              {resumeTitle} ({cvData.personalInfo?.fullName || 'Draft'})
            </div>
          </div>

          <div className="rounded-xl bg-[#090D16] border border-white/10 p-3.5">
            <div className="flex items-center gap-2 text-xs font-bold text-white">
              <Briefcase className="w-3.5 h-3.5 text-cyan-400" />
              Target Role
            </div>
            <div className="text-xs text-slate-300 mt-1">
              {targetRole || activeRoadmap?.target_role || cvData.personalInfo?.jobTitle || 'Not set yet'}
            </div>
          </div>

          <div className="rounded-xl bg-[#090D16] border border-white/10 p-3.5">
            <div className="flex items-center gap-2 text-xs font-bold text-white">
              <Target className="w-3.5 h-3.5 text-emerald-400" />
              Latest ATS Score
            </div>
            <div className="text-xs text-slate-300 mt-1">
              {latestAtsResult
                ? `${latestAtsResult.overall_score}/100 (Grade ${latestAtsResult.grade})`
                : 'Run an ATS scan to inject score & weaknesses'}
            </div>
          </div>

          <div className="rounded-xl bg-[#090D16] border border-white/10 p-3.5">
            <div className="flex items-center gap-2 text-xs font-bold text-white">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
              Tracked Skill Gaps
            </div>
            <div className="flex flex-wrap gap-1.5 mt-2">
              {activeRoadmap?.missing_skills?.length > 0 ? (
                activeRoadmap.missing_skills.slice(0, 8).map((m, idx) => (
                  <span
                    key={idx}
                    className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/25 text-[10.5px] font-medium text-amber-300"
                  >
                    {typeof m === 'string' ? m : m.skill}
                  </span>
                ))
              ) : (
                <span className="text-xs text-slate-500">No roadmap generated yet</span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
