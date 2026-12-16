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
    <div className="w-full max-w-none grid grid-cols-1 lg:grid-cols-12 gap-6 h-[calc(100vh-7.5rem)]">
      {/* Main Chat Panel */}
      <div className="lg:col-span-8 min-w-0 rounded-xl bg-white border border-[#E2E8F0] shadow-soft flex flex-col overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E2E8F0] flex items-center justify-between bg-white">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#F0FDFA] text-[#0F766E] flex items-center justify-center">
              <Bot className="w-4 h-4" />
            </div>
            <div>
              <h1 className="text-sm font-bold text-[#111827]">
                CareerPilot AI Copilot
              </h1>
              <p className="text-xs text-[#6B7280]">
                Context-aware career, CV &amp; interview advisor
              </p>
            </div>
          </div>

          <button
            onClick={clearHistory}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-xs font-semibold text-[#4B5563] hover:text-rose-600 hover:bg-rose-50 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear Chat
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-[#F7F9F8]">
          {messages.length === 0 && (
            <div className="max-w-lg mx-auto text-center py-10">
              <div className="w-12 h-12 rounded-xl bg-[#F0FDFA] text-[#0F766E] flex items-center justify-center mx-auto mb-3">
                <Sparkles className="w-6 h-6" />
              </div>
              <h2 className="text-lg font-bold text-[#111827]">
                Your Personalized Career Strategist
              </h2>
              <p className="text-xs text-[#4B5563] mt-1.5 leading-relaxed">
                Every message automatically receives your active CV, latest ATS score, missing skills, and target job role.
              </p>
              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-left">
                {followups.map((prompt, i) => (
                  <button
                    key={i}
                    onClick={() => sendMessage(prompt)}
                    className="p-3 rounded-xl bg-white border border-[#E2E8F0] hover:border-[#0F766E] hover:bg-[#F0FDFA]/40 text-xs font-medium text-[#111827] transition-colors"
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
                className={`max-w-[82%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-[#0F766E] text-white font-medium rounded-br-sm'
                    : 'bg-white border border-[#E2E8F0] text-[#111827] rounded-bl-sm prose prose-sm max-w-none'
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
              <div className="bg-white border border-[#E2E8F0] rounded-xl px-4 py-3 flex items-center gap-2 text-xs text-[#4B5563]">
                <Loader2 className="w-4 h-4 animate-spin text-[#0F766E]" />
                Thinking with your CV &amp; ATS context...
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-lg bg-rose-50 border border-rose-200 px-4 py-2.5 text-xs text-rose-700">
              {error}
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {messages.length > 0 && followups.length > 0 && !loading && (
          <div className="px-4 py-2 border-t border-[#E2E8F0] bg-white flex gap-2 overflow-x-auto">
            {followups.map((q, idx) => (
              <button
                key={idx}
                onClick={() => sendMessage(q)}
                className="shrink-0 px-3 py-1 rounded-full bg-[#F3F4F6] hover:bg-[#F0FDFA] text-xs font-medium text-[#4B5563] hover:text-[#0F766E] transition-colors"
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
          className="p-4 border-t border-[#E2E8F0] bg-white flex items-center gap-3"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask for CV bullet rewrites, interview prep, or job strategy..."
            className="flex-1 px-4 py-2.5 rounded-lg border border-[#E2E8F0] bg-[#F7F9F8] focus:bg-white text-sm text-[#111827] placeholder:text-[#6B7280] focus:outline-none focus:border-[#0F766E]"
          />
          <button
            type="submit"
            disabled={!input.trim() || loading}
            className="px-5 py-2.5 rounded-lg bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-semibold flex items-center gap-2 disabled:opacity-50 transition-colors"
          >
            <Send className="w-4 h-4" />
            Send
          </button>
        </form>
      </div>

      {/* Right Context Injection Inspector */}
      <div className="lg:col-span-4 min-w-0 rounded-xl bg-white border border-[#E2E8F0] p-5 shadow-soft space-y-4 overflow-y-auto">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0F766E]">
          <Sparkles className="w-4 h-4" />
          Live Injected Context
        </div>
        <p className="text-xs text-[#6B7280] leading-relaxed">
          The chatbot automatically receives these signals on every turn:
        </p>

        <div className="space-y-3">
          <div className="rounded-lg bg-[#F7F9F8] border border-[#E2E8F0] p-3.5">
            <div className="flex items-center gap-2 text-xs font-bold text-[#111827]">
              <FileText className="w-3.5 h-3.5 text-[#0F766E]" />
              Active CV
            </div>
            <div className="text-xs text-[#4B5563] mt-1">
              {resumeTitle} ({cvData.personalInfo?.fullName || 'Your Name'})
            </div>
          </div>

          <div className="rounded-lg bg-[#F7F9F8] border border-[#E2E8F0] p-3.5">
            <div className="flex items-center gap-2 text-xs font-bold text-[#111827]">
              <Briefcase className="w-3.5 h-3.5 text-[#0F766E]" />
              Target Role
            </div>
            <div className="text-xs text-[#4B5563] mt-1">
              {targetRole || activeRoadmap?.target_role || cvData.personalInfo?.jobTitle || 'Not set yet'}
            </div>
          </div>

          <div className="rounded-lg bg-[#F7F9F8] border border-[#E2E8F0] p-3.5">
            <div className="flex items-center gap-2 text-xs font-bold text-[#111827]">
              <Target className="w-3.5 h-3.5 text-[#D97706]" />
              Latest ATS Score
            </div>
            <div className="text-xs text-[#4B5563] mt-1">
              {latestAtsResult
                ? `${latestAtsResult.overall_score}/100 (Grade ${latestAtsResult.grade})`
                : 'Run an ATS scan to inject score & weaknesses'}
            </div>
          </div>

          <div className="rounded-lg bg-[#F7F9F8] border border-[#E2E8F0] p-3.5">
            <div className="flex items-center gap-2 text-xs font-bold text-[#111827]">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
              Tracked Skill Gaps
            </div>
            <div className="flex flex-wrap gap-1.5 mt-2">
              {activeRoadmap?.missing_skills?.length > 0 ? (
                activeRoadmap.missing_skills.slice(0, 8).map((m, idx) => (
                  <span
                    key={idx}
                    className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-[10.5px] font-medium text-amber-800"
                  >
                    {typeof m === 'string' ? m : m.skill}
                  </span>
                ))
              ) : (
                <span className="text-xs text-[#6B7280]">No roadmap generated yet</span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
