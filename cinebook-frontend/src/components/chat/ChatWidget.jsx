import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { chatApi } from '../../api/client';
import ChatCards from './ChatCards';

const SESSION_KEY = 'cinebook_chat_session';
const MESSAGES_KEY = 'cinebook_chat_messages';
const MAX_LENGTH = 500;
const WELCOME = {
  role: 'bot',
  text: "Hi! I'm the Cinebook assistant. I can help you find movies, check showtimes and prices, or look up your bookings.",
  suggestions: ["What's showing now?", 'Showtimes tonight', 'Thrillers under $15', 'My bookings'],
};

function sessionId() {
  let id = sessionStorage.getItem(SESSION_KEY);
  if (!id) {
    id = (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`);
    sessionStorage.setItem(SESSION_KEY, id);
  }
  return id;
}

function loadMessages() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(MESSAGES_KEY));
    if (Array.isArray(saved) && saved.length) return saved;
  } catch { /* ignore */ }
  return [WELCOME];
}

export default function ChatWidget() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState(loadMessages);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const listRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    sessionStorage.setItem(MESSAGES_KEY, JSON.stringify(messages.slice(-30)));
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, loading, open]);

  useEffect(() => {
    if (!open) return undefined;
    inputRef.current?.focus();
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  // The assistant is for shoppers; keep it out of the admin console.
  if (pathname.startsWith('/admin')) return null;

  async function send(text) {
    const message = text.trim();
    if (!message || loading) return;
    setInput('');
    setMessages((m) => [...m, { role: 'user', text: message }]);
    setLoading(true);
    const reply = await chatApi.send(sessionId(), message);
    setMessages((m) => [...m, {
      role: 'bot',
      text: reply.text,
      cards: reply.cards,
      suggestions: reply.suggestions,
      needsLogin: reply.needsLogin,
      error: reply.error,
    }]);
    setLoading(false);
  }

  function newChat() {
    chatApi.reset(sessionId());
    sessionStorage.removeItem(SESSION_KEY);
    setMessages([WELCOME]);
  }

  const lastBot = [...messages].reverse().find((m) => m.role === 'bot');
  const close = () => setOpen(false);

  return (
    <>
      {!open && (
        <button type="button" className="chat-fab" onClick={() => setOpen(true)} aria-label="Open Cinebook assistant">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z" />
          </svg>
        </button>
      )}

      {open && (
        <section className="chat-panel" role="dialog" aria-label="Cinebook assistant">
          <header className="chat-head">
            <div>
              <div style={{ fontWeight: 600, fontSize: 16 }}>Cinebook assistant</div>
              <div style={{ fontSize: 12, color: '#6e6e73' }}>Movies, showtimes &amp; bookings</div>
            </div>
            <div style={{ display: 'flex', gap: 4 }}>
              <button type="button" className="chat-icon-btn" onClick={newChat} aria-label="Start a new chat" title="New chat">↺</button>
              <button type="button" className="chat-icon-btn" onClick={close} aria-label="Close chat">✕</button>
            </div>
          </header>

          <div className="chat-list" ref={listRef} aria-live="polite">
            {messages.map((m, i) => (
              <div key={i} className={`chat-row ${m.role}`}>
                <div className={`chat-bubble ${m.role}${m.error ? ' error' : ''}`}>{m.text}</div>
                {m.role === 'bot' && <ChatCards cards={m.cards} onNavigate={close} />}
                {m.needsLogin && (
                  <Link to="/signin" onClick={close} className="chat-link-btn">Sign in</Link>
                )}
              </div>
            ))}
            {loading && (
              <div className="chat-row bot">
                <div className="chat-bubble bot chat-typing" aria-label="Assistant is typing"><span /><span /><span /></div>
              </div>
            )}
          </div>

          {!loading && lastBot?.suggestions?.length > 0 && (
            <div className="chat-chips">
              {lastBot.suggestions.map((s) => (
                <button key={s} type="button" onClick={() => send(s)}>{s}</button>
              ))}
            </div>
          )}

          <form className="chat-input" onSubmit={(e) => { e.preventDefault(); send(input); }}>
            <input
              ref={inputRef}
              value={input}
              maxLength={MAX_LENGTH}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about movies or showtimes…"
              aria-label="Message"
              disabled={loading}
            />
            <button type="submit" disabled={loading || !input.trim()}>Send</button>
          </form>
        </section>
      )}
    </>
  );
}
