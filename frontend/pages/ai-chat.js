import { useState, useEffect, useRef } from 'react';
import AppLayout from '../components/layout/AppLayout';
import { aiChat, aiHealth, fetchAIChats, fetchAIChatById, deleteAIChat, fetchNotes, aiSummarize, aiQuiz, fetchSyllabusSubjects } from '../lib/api';
import toast from 'react-hot-toast';
import styles from '../styles/AIChat.module.css';

const DEFAULT_SUBJECTS = ['Computer Science', 'Mathematics', 'Physics', 'English', 'Statistics'];

export default function AIChatPage() {
  const [chats, setChats] = useState([]);
  const [activeChatId, setActiveChatId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [ollamaOk, setOllamaOk] = useState(null);
  const [notes, setNotes] = useState([]);
  const [selectedNote, setSelectedNote] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [subjects, setSubjects] = useState(DEFAULT_SUBJECTS);
  const [showNotePanel, setShowNotePanel] = useState(false);
  const [quizData, setQuizData] = useState(null);
  const [quizAnswers, setQuizAnswers] = useState({});
  const [showQuizResults, setShowQuizResults] = useState(false);
  const msgEnd = useRef(null);

  useEffect(() => {
    aiHealth().then((r) => setOllamaOk(r.data.ok)).catch(() => setOllamaOk(false));
    fetchAIChats().then((r) => setChats(r.data)).catch(() => {});
    fetchNotes().then((r) => setNotes(r.data)).catch(() => {});
    fetchSyllabusSubjects().then((r) => {
      if (r.data && r.data.subjects && r.data.subjects.length) {
        setSubjects(r.data.subjects);
        setSelectedSubject((s) => s || r.data.subjects[0]);
      }
    }).catch(() => {});
  }, []);

  useEffect(() => {
    msgEnd.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const loadChat = async (id) => {
    try {
      const { data } = await fetchAIChatById(id);
      setActiveChatId(data._id);
      setMessages(data.messages || []);
      setSelectedSubject(data.subject || '');
    } catch { toast.error('Failed to load chat'); }
  };

  const handleNewChat = () => {
    setActiveChatId(null);
    setMessages([]);
    setSelectedNote('');
    setSelectedSubject('');
    setQuizData(null);
  };

  const handleSend = async () => {
    if (!input.trim() || loading) return;
    const userMsg = input.trim();
    setInput('');
    setMessages((prev) => [...prev, { role: 'user', content: userMsg }]);
    setLoading(true);

    try {
      const { data } = await aiChat({
        message: userMsg,
        chatId: activeChatId,
        noteId: selectedNote || undefined,
        subject: selectedSubject || undefined,
      });
      setActiveChatId(data.chatId);
      setMessages((prev) => [...prev, { role: 'assistant', content: data.response }]);
      // Refresh chat list
      fetchAIChats().then((r) => setChats(r.data)).catch(() => {});
    } catch (err) {
      const msg = err.response?.data?.message || 'AI not available. Is Ollama running?';
      toast.error(msg);
      setMessages((prev) => [...prev, { role: 'assistant', content: `Error: ${msg}` }]);
    } finally {
      setLoading(false);
    }
  };

  const handleSummarize = async (noteId) => {
    setLoading(true);
    try {
      const { data } = await aiSummarize({ noteId });
      setMessages((prev) => [
        ...prev,
        { role: 'user', content: `Summarize note: "${data.noteTitle}"` },
        { role: 'assistant', content: data.summary },
      ]);
      toast.success('Summary generated!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to summarize');
    } finally { setLoading(false); }
  };

  const handleQuiz = async (noteId) => {
    setLoading(true);
    try {
      const { data } = await aiQuiz({ noteId, count: 5 });
      setQuizData(data);
      setQuizAnswers({});
      setShowQuizResults(false);
      toast.success(`Quiz generated from "${data.noteTitle}"!`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to generate quiz');
    } finally { setLoading(false); }
  };

  const handleDeleteChat = async (id) => {
    try {
      await deleteAIChat(id);
      setChats((prev) => prev.filter((c) => c._id !== id));
      if (activeChatId === id) handleNewChat();
      toast.success('Chat deleted');
    } catch { toast.error('Delete failed'); }
  };

  const quizScore = quizData?.quiz
    ? quizData.quiz.filter((q, i) => quizAnswers[i] === q.correct).length
    : 0;

  return (
    <AppLayout>
      <div className={styles.container}>
        {/* Sidebar — Chat History */}
        <div className={styles.sidebar}>
          <div className={styles.sideHeader}>
            <span className={styles.sideTitle}>AI Assistant</span>
            <button className={styles.newChatBtn} onClick={handleNewChat}>+ New</button>
          </div>

          <div className={styles.statusPill} data-ok={ollamaOk}>
            <span className={styles.statusDot} />
            {ollamaOk === null ? 'Checking...' : ollamaOk ? 'Ollama Online' : 'Ollama Offline'}
          </div>

          <div className={styles.chatList}>
            {chats.map((c) => (
              <div key={c._id}
                className={`${styles.chatItem} ${activeChatId === c._id ? styles.chatActive : ''}`}
                onClick={() => loadChat(c._id)}>
                <div className={styles.chatItemTitle}>{c.title}</div>
                <div className={styles.chatItemMeta}>
                  {c.messageCount} msgs · {new Date(c.updatedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
                </div>
                <button className={styles.chatDeleteBtn} onClick={(e) => { e.stopPropagation(); handleDeleteChat(c._id); }}>x</button>
              </div>
            ))}
            {chats.length === 0 && <div className={styles.empty}>No chats yet. Start a conversation!</div>}
          </div>

          {/* Notes Panel Toggle */}
          <button className={styles.noteToggle} onClick={() => setShowNotePanel(!showNotePanel)}>
            {showNotePanel ? 'Hide Notes' : 'Link Notes'}
          </button>

          {showNotePanel && (
            <div className={styles.notePanel}>
                <select className={styles.noteSelect} value={selectedSubject} onChange={(e) => setSelectedSubject(e.target.value)}>
                <option value="">All subjects</option>
                {subjects.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <div className={styles.noteList}>
                {notes
                  .filter((n) => !selectedSubject || n.subject === selectedSubject)
                  .map((n) => (
                    <div key={n._id} className={`${styles.noteItem} ${selectedNote === n._id ? styles.noteActive : ''}`}>
                      <div className={styles.noteItemTitle} onClick={() => setSelectedNote(selectedNote === n._id ? '' : n._id)}>
                        {n.title}
                      </div>
                      <div className={styles.noteActions}>
                        <button onClick={() => handleSummarize(n._id)} disabled={loading} title="Summarize">S</button>
                        <button onClick={() => handleQuiz(n._id)} disabled={loading} title="Quiz">Q</button>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>

        {/* Main Chat Area */}
        <div className={styles.main}>
          {quizData ? (
            <div className={styles.quizContainer}>
              <div className={styles.quizHeader}>
                <h2>Quiz: {quizData.noteTitle}</h2>
                <button className={styles.closeQuiz} onClick={() => setQuizData(null)}>Back to Chat</button>
              </div>
              {quizData.quiz.map((q, qi) => (
                <div key={qi} className={styles.quizQuestion}>
                  <div className={styles.qText}><strong>Q{qi + 1}.</strong> {q.question}</div>
                  <div className={styles.qOptions}>
                    {q.options.map((opt, oi) => {
                      let cls = styles.qOption;
                      if (showQuizResults) {
                        if (oi === q.correct) cls += ` ${styles.qCorrect}`;
                        else if (quizAnswers[qi] === oi) cls += ` ${styles.qWrong}`;
                      } else if (quizAnswers[qi] === oi) {
                        cls += ` ${styles.qSelected}`;
                      }
                      return (
                        <button key={oi} className={cls} onClick={() => !showQuizResults && setQuizAnswers({ ...quizAnswers, [qi]: oi })}>
                          {String.fromCharCode(65 + oi)}. {opt}
                        </button>
                      );
                    })}
                  </div>
                  {showQuizResults && q.explanation && (
                    <div className={styles.qExplanation}>{q.explanation}</div>
                  )}
                </div>
              ))}
              {!showQuizResults ? (
                <button className={styles.submitQuiz} onClick={() => setShowQuizResults(true)}
                  disabled={Object.keys(quizAnswers).length < quizData.quiz.length}>
                  Submit ({Object.keys(quizAnswers).length}/{quizData.quiz.length} answered)
                </button>
              ) : (
                <div className={styles.quizResult}>
                  Score: {quizScore}/{quizData.quiz.length} ({Math.round((quizScore / quizData.quiz.length) * 100)}%)
                </div>
              )}
            </div>
          ) : (
            <>
              <div className={styles.messages}>
                {messages.length === 0 && (
                  <div className={styles.welcome}>
                    <div className={styles.welcomeIcon}>AI</div>
                    <h2>Campus Connect AI</h2>
                    <p>Powered by Ollama (Local LLM — Zero API cost)</p>
                    <div className={styles.suggestions}>
                      {['Explain binary search trees', 'What is polymorphism in OOP?', 'Help me with integration by parts', 'Summarize my latest notes'].map((s) => (
                        <button key={s} className={styles.suggestion} onClick={() => { setInput(s); }}>{s}</button>
                      ))}
                    </div>
                    {selectedNote && <div className={styles.contextBadge}>Context: Note linked</div>}
                    {selectedSubject && <div className={styles.contextBadge}>Subject: {selectedSubject}</div>}
                  </div>
                )}
                {messages.map((m, i) => (
                  <div key={i} className={`${styles.msg} ${styles[m.role]}`}>
                    <div className={styles.msgAvatar}>{m.role === 'user' ? 'You' : 'AI'}</div>
                    <div className={styles.msgContent}>
                      <pre className={styles.msgText}>{m.content}</pre>
                    </div>
                  </div>
                ))}
                {loading && (
                  <div className={`${styles.msg} ${styles.assistant}`}>
                    <div className={styles.msgAvatar}>AI</div>
                    <div className={styles.msgContent}>
                      <div className={styles.typing}><span /><span /><span /></div>
                    </div>
                  </div>
                )}
                <div ref={msgEnd} />
              </div>

              <div className={styles.inputArea}>
                {selectedNote && <span className={styles.inputBadge}>Note linked</span>}
                <input
                  className={styles.chatInput}
                  placeholder={ollamaOk ? 'Ask anything about your studies...' : 'Ollama is offline — start it with: ollama serve'}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                  disabled={loading || !ollamaOk}
                />
                <button className={styles.sendBtn} onClick={handleSend} disabled={loading || !input.trim() || !ollamaOk}>
                  {loading ? '...' : 'Send'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
