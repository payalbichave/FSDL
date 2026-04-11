import { useState, useEffect, useRef } from 'react';
import AppLayout from '../components/layout/AppLayout';
import { fetchSkillPaths, fetchSkillProgress, fetchSkillStats, enrollSkillPath, completeMilestone, seedSkillPaths, assessSkill } from '../lib/api';
import toast from 'react-hot-toast';
import styles from '../styles/Skills.module.css';

const DIFF_COLOR = { beginner: 'var(--teal)', intermediate: 'var(--amber)', advanced: 'var(--coral)' };
const CAT_LABEL = { technical: 'Technical', 'soft-skill': 'Soft Skill', academic: 'Academic' };

export default function SkillsPage() {
  const [paths, setPaths] = useState([]);
  const [progress, setProgress] = useState([]);
  const [stats, setStats] = useState(null);
  const [filterCat, setFilterCat] = useState('');
  const [activePath, setActivePath] = useState(null);
  const [seeded, setSeeded] = useState(false);
  const [quiz, setQuiz] = useState(null);
  const [quizAnswers, setQuizAnswers] = useState({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizLoading, setQuizLoading] = useState(false);
  const [quizHistory, setQuizHistory] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const [viewingPast, setViewingPast] = useState(null); // viewing a past quiz result
  const radarRef = useRef(null);
  const chartRef = useRef(null);

  // Load quiz history from localStorage
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('cc_quiz_history') || '[]');
      setQuizHistory(saved);
    } catch { setQuizHistory([]); }
  }, []);

  const saveQuizResult = (result) => {
    const updated = [result, ...quizHistory].slice(0, 30); // keep last 30
    setQuizHistory(updated);
    localStorage.setItem('cc_quiz_history', JSON.stringify(updated));
  };

  const load = () => {
    const params = {};
    if (filterCat) params.category = filterCat;
    fetchSkillPaths(params).then((r) => setPaths(r.data)).catch(() => {});
    fetchSkillProgress().then((r) => setProgress(r.data)).catch(() => {});
    fetchSkillStats().then((r) => setStats(r.data)).catch(() => {});
  };

  useEffect(() => { load(); }, [filterCat]);

  // Radar chart
  useEffect(() => {
    if (!stats || typeof window === 'undefined' || !radarRef.current) return;
    import('chart.js').then(({ Chart, registerables }) => {
      Chart.register(...registerables);
      if (chartRef.current) chartRef.current.destroy();

      const cats = Object.keys(stats.categories);
      if (cats.length === 0) return;
      chartRef.current = new Chart(radarRef.current, {
        type: 'radar',
        data: {
          labels: cats.map((c) => CAT_LABEL[c] || c),
          datasets: [{
            label: 'XP Earned',
            data: cats.map((c) => stats.categories[c].xp),
            backgroundColor: 'rgba(167,49,33,0.2)',
            borderColor: 'var(--primary)',
            borderWidth: 2,
            pointBackgroundColor: 'var(--primary)',
          }],
        },
        options: {
          responsive: true, maintainAspectRatio: false,
          scales: { r: { grid: { color: 'rgba(167,49,33,0.1)' }, ticks: { display: false }, pointLabels: { color: 'var(--text2)', font: { size: 12 } } } },
          plugins: { legend: { display: false } },
        },
      });
    });
    return () => chartRef.current?.destroy();
  }, [stats]);

  const handleSeed = async (force = false) => {
    try {
      const { data } = await seedSkillPaths(force);
      toast.success(data.message);
      setSeeded(true);
      load();
    } catch { toast.error('Seed failed'); }
  };

  const handleEnroll = async (pathId) => {
    try {
      await enrollSkillPath(pathId);
      toast.success('Enrolled!');
      load();
    } catch { toast.error('Enroll failed'); }
  };

  const handleComplete = async (pathId, milestoneId) => {
    try {
      await completeMilestone(pathId, milestoneId);
      toast.success('Milestone completed! +25 XP');
      load();
    } catch { toast.error('Failed to complete milestone'); }
  };

  const getPathProgress = (pathId) => {
    return progress.find((p) => (p.skillPathId?._id || p.skillPathId) === pathId);
  };

  const handleStartQuiz = async (pathId, milestoneId) => {
    setQuizLoading(true);
    setQuiz(null);
    setQuizAnswers({});
    setQuizSubmitted(false);
    setViewingPast(null);
    try {
      const body = { pathId };
      if (milestoneId) body.milestoneId = milestoneId;
      const { data } = await assessSkill(body);
      if (!data.quiz || data.quiz.length === 0) {
        toast.error('Could not generate quiz. Is Ollama running?');
        return;
      }
      data._pathId = pathId;
      data._milestoneId = milestoneId || null;
      setQuiz(data);
    } catch {
      toast.error('Quiz generation failed. Make sure Ollama is running.');
    } finally {
      setQuizLoading(false);
    }
  };

  const handleSelectAnswer = (qIdx, optIdx) => {
    if (quizSubmitted) return;
    setQuizAnswers((prev) => ({ ...prev, [qIdx]: optIdx }));
  };

  const handleSubmitQuiz = () => {
    if (!quiz?.quiz) return;
    if (Object.keys(quizAnswers).length < quiz.quiz.length) {
      toast.error('Answer all questions before submitting');
      return;
    }
    setQuizSubmitted(true);
    const total = quiz.quiz.length;
    const correct = quiz.quiz.filter((q, i) => quizAnswers[i] === q.correct).length;
    const wrong = total - correct;
    const pct = Math.round((correct / total) * 100);

    // Save to history
    saveQuizResult({
      id: Date.now(),
      date: new Date().toISOString(),
      pathName: quiz.pathName,
      topicName: quiz.topicName,
      score: correct,
      total,
      pct,
      questions: quiz.quiz.map((q, i) => ({
        question: q.question,
        options: q.options,
        correct: q.correct,
        selected: quizAnswers[i],
        isCorrect: quizAnswers[i] === q.correct,
        explanation: q.explanation,
      })),
      notesUsed: quiz.notesUsed,
    });

    if (pct >= 80) toast.success(`${correct}/${total} correct (${pct}%)`);
    else if (pct >= 50) toast(`${correct}/${total} — ${wrong} wrong. Keep studying!`);
    else toast.error(`${correct}/${total} — ${wrong} wrong. Review your notes!`);
  };

  const closeQuiz = () => {
    setQuiz(null); setQuizAnswers({}); setQuizSubmitted(false); setViewingPast(null);
  };

  const quizScore = quiz?.quiz ? quiz.quiz.filter((q, i) => quizAnswers[i] === q.correct).length : 0;

  return (
    <AppLayout>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28 }}>
        <div>
          <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: 26, color: 'var(--text)' }}>Skill Development</h1>
          <p style={{ fontSize: 13, color: 'var(--text3)', marginTop: 5 }}>
            {paths.length} paths available · {stats?.totalXP || 0} XP earned
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {!seeded && <button className={styles.seedBtn} onClick={() => handleSeed(false)}>Load Skill Paths</button>}
          {paths.length > 0 && <button className={styles.seedBtn} style={{ opacity: 0.7, fontSize: 11 }} onClick={() => { if (confirm('This will reset all skill paths and progress. Continue?')) handleSeed(true); }}>Reseed (Syllabus Update)</button>}
        </div>
      </div>

      {/* Stats Row */}
      {stats && (
        <div className={styles.statsRow}>
          <div className={styles.statBox}>
            <div className={styles.statValue}>{stats.totalXP}</div>
            <div className={styles.statLabel}>Total XP</div>
          </div>
          <div className={styles.statBox}>
            <div className={styles.statValue}>{stats.activePaths}</div>
            <div className={styles.statLabel}>Active Paths</div>
          </div>
          <div className={styles.statBox}>
            <div className={styles.statValue}>{stats.completedPaths}</div>
            <div className={styles.statLabel}>Completed</div>
          </div>
          <div className={styles.statBox} style={{ minWidth: 180 }}>
            <div style={{ height: 120, position: 'relative' }}>
              {Object.keys(stats.categories).length > 0 ? (
                <canvas ref={radarRef} />
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text3)', fontSize: 12 }}>Enroll to see chart</div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Filter */}
      <div className={styles.filterRow}>
        {['', 'technical', 'soft-skill', 'academic'].map((c) => (
          <button key={c} className={`${styles.filterBtn} ${filterCat === c ? styles.filterActive : ''}`}
            onClick={() => setFilterCat(c)}>
            {c ? (CAT_LABEL[c] || c) : 'All'}
          </button>
        ))}
      </div>

      {/* Active Path Detail */}
      {activePath && (
        <div className={styles.detailCard}>
          <div className={styles.detailHeader}>
            <div>
              <span className={styles.detailIcon}>{activePath.icon}</span>
              <span className={styles.detailName}>{activePath.name}</span>
              <span className={styles.diffBadge} style={{ color: DIFF_COLOR[activePath.difficulty] }}>{activePath.difficulty}</span>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              {getPathProgress(activePath._id) && (
                <button className={styles.quizBtn} onClick={() => handleStartQuiz(activePath._id, null)} disabled={quizLoading}>
                  {quizLoading ? 'Generating...' : 'Quiz (All Topics)'}
                </button>
              )}
              <button className={styles.closeBtn} onClick={() => setActivePath(null)}>Close</button>
            </div>
          </div>
          <p className={styles.detailDesc}>{activePath.description}</p>
          <div className={styles.milestones}>
            {activePath.milestones.map((m) => {
              const prog = getPathProgress(activePath._id);
              const done = prog?.completedMilestones?.includes(m._id);
              return (
                <div key={m._id} className={`${styles.milestone} ${done ? styles.mDone : ''}`}>
                  <div className={styles.mCheck}>{done ? '\u2713' : m.order}</div>
                  <div className={styles.mContent}>
                    <div className={styles.mTitle}>{m.title}</div>
                    <div className={styles.mDesc}>{m.description}</div>
                    {m.resources?.length > 0 && (
                      <div className={styles.mResources}>
                        {m.resources.map((r, i) => (
                          <span key={i} className={styles.mResource}>
                            {r.startsWith('http') ? <a href={r} target="_blank" rel="noopener noreferrer">{r.split('/').pop() || r}</a> : r}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, alignSelf: 'center' }}>
                    {prog && (
                      <button className={styles.quizBtn} style={{ fontSize: 10, padding: '4px 10px' }} onClick={(e) => { e.stopPropagation(); handleStartQuiz(activePath._id, m._id); }} disabled={quizLoading}>
                        Quiz
                      </button>
                    )}
                    {!done && prog && (
                      <button className={styles.completeBtn} onClick={() => handleComplete(activePath._id, m._id)}>Complete</button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Path Grid */}
      <div className={styles.grid}>
        {paths.map((p) => {
          const prog = getPathProgress(p._id);
          const totalM = p.milestones.length;
          const doneM = prog?.completedMilestones?.length || 0;
          const pct = totalM > 0 ? Math.round((doneM / totalM) * 100) : 0;

          return (
            <div key={p._id} className={styles.card} onClick={() => setActivePath(p)}>
              <div className={styles.cardTop}>
                <span className={styles.cardIcon}>{p.icon}</span>
                <span className={`${styles.catBadge} ${styles['cat_' + p.category.replace('-', '')]}`}>
                  {CAT_LABEL[p.category] || p.category}
                </span>
              </div>
              <div className={styles.cardName}>{p.name}</div>
              <div className={styles.cardDesc}>{p.description}</div>
              <div className={styles.cardMeta}>
                <span style={{ color: DIFF_COLOR[p.difficulty] }}>{p.difficulty}</span>
                <span>{p.estimatedHours}h</span>
                <span>{totalM} milestones</span>
              </div>
              {prog ? (
                <div className={styles.progressWrap}>
                  <div className={styles.progressBar}>
                    <div className={styles.progressFill} style={{ width: `${pct}%` }} />
                  </div>
                  <span className={styles.progressText}>{pct}%</span>
                </div>
              ) : (
                <button className={styles.enrollBtn} onClick={(e) => { e.stopPropagation(); handleEnroll(p._id); }}>
                  Enroll
                </button>
              )}
            </div>
          );
        })}
        {paths.length === 0 && (
          <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: 40, color: 'var(--text3)', fontSize: 13 }}>
            No skill paths yet. Click "Load Skill Paths" to get started.
          </div>
        )}
      </div>
      {/* Quiz History Button */}
      {quizHistory.length > 0 && (
        <div style={{ marginTop: 20, textAlign: 'center' }}>
          <button className={styles.closeBtn} onClick={() => setShowHistory(!showHistory)}>
            {showHistory ? 'Hide' : 'View'} Quiz History ({quizHistory.length})
          </button>
        </div>
      )}

      {/* Quiz History Panel */}
      {showHistory && quizHistory.length > 0 && (
        <div className={styles.historyPanel}>
          <div className={styles.panelLabel}>Past Quizzes</div>
          <div className={styles.historyList}>
            {quizHistory.map((h) => (
              <div key={h.id} className={styles.historyItem} onClick={() => { setViewingPast(h); setShowHistory(false); }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text)' }}>{h.topicName || h.pathName}</div>
                  {h.topicName && <div style={{ fontSize: 11, color: 'var(--text3)' }}>{h.pathName}</div>}
                  <div style={{ fontSize: 10, color: 'var(--text3)', marginTop: 2 }}>
                    {new Date(h.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
                <div className={styles.historyScore} style={{ color: h.pct >= 80 ? 'var(--teal)' : h.pct >= 50 ? 'var(--amber)' : 'var(--coral)' }}>
                  {h.score}/{h.total} ({h.pct}%)
                </div>
              </div>
            ))}
          </div>
          <button className={styles.dangerBtn} onClick={() => { localStorage.removeItem('cc_quiz_history'); setQuizHistory([]); toast.success('History cleared'); }}>
            Clear History
          </button>
        </div>
      )}

      {/* Quiz Modal — active quiz OR viewing past result */}
      {(quiz || quizLoading || viewingPast) && (
        <div className={styles.quizOverlay} onClick={() => { if (!quizLoading) closeQuiz(); }}>
          <div className={styles.quizModal} onClick={(e) => e.stopPropagation()}>
            {quizLoading ? (
              <div className={styles.quizLoading}>
                <div className={styles.spinner} />
                <p style={{ marginTop: 16, color: 'var(--text3)', fontSize: 13 }}>Generating quiz from your notes...</p>
              </div>
            ) : viewingPast ? (
              /* Viewing a past quiz result */
              <>
                <div className={styles.quizHeader}>
                  <div style={{ flex: 1 }}>
                    <h3 style={{ margin: 0, fontSize: 16, color: 'var(--text)' }}>
                      {viewingPast.topicName || viewingPast.pathName} — Results
                    </h3>
                    <p style={{ fontSize: 11, color: 'var(--text3)', marginTop: 2 }}>
                      {new Date(viewingPast.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                  <div className={styles.scoreBox} style={{ borderColor: viewingPast.pct >= 80 ? 'rgba(0,201,167,0.3)' : viewingPast.pct >= 50 ? 'rgba(255,184,76,0.3)' : 'rgba(255,107,107,0.3)' }}>
                    <span className={styles.scoreNum} style={{ color: viewingPast.pct >= 80 ? 'var(--teal)' : viewingPast.pct >= 50 ? 'var(--amber)' : 'var(--coral)' }}>{viewingPast.score}/{viewingPast.total}</span>
                    <span className={styles.scoreLabel}>{viewingPast.pct}%</span>
                  </div>
                  <button className={styles.closeBtn} onClick={closeQuiz}>X</button>
                </div>
                {/* Assessment summary */}
                <div className={styles.assessmentBar}>
                  <div className={styles.assessCorrect} style={{ width: `${viewingPast.pct}%` }} />
                </div>
                <div style={{ padding: '0 24px 8px', display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text3)' }}>
                  <span style={{ color: 'var(--teal)' }}>{viewingPast.score} correct</span>
                  <span style={{ color: 'var(--coral)' }}>{viewingPast.total - viewingPast.score} wrong</span>
                </div>
                <div className={styles.quizBody}>
                  {viewingPast.questions.map((q, qi) => (
                    <div key={qi} className={styles.quizQuestion}>
                      <div className={styles.qNum} style={{ color: q.isCorrect ? 'var(--teal)' : 'var(--coral)' }}>
                        {q.isCorrect ? '\u2713' : '\u2717'} Q{qi + 1}
                      </div>
                      <div className={styles.qText}>{q.question}</div>
                      <div className={styles.qOptions}>
                        {q.options.map((opt, oi) => {
                          let cls = styles.qOption;
                          if (oi === q.correct) cls += ` ${styles.qCorrect}`;
                          else if (q.selected === oi && oi !== q.correct) cls += ` ${styles.qWrong}`;
                          return <div key={oi} className={cls}><span className={styles.optLetter}>{String.fromCharCode(65 + oi)}</span>{opt}</div>;
                        })}
                      </div>
                      {q.explanation && (
                        <div className={styles.qExplanation}>
                          <strong>{q.isCorrect ? 'Correct!' : `Wrong — you picked ${String.fromCharCode(65 + q.selected)}.`}</strong> {q.explanation}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
                <div className={styles.quizFooter}>
                  <button className={styles.closeBtn} onClick={closeQuiz}>Close</button>
                </div>
              </>
            ) : quiz?.quiz ? (
              /* Active quiz */
              <>
                <div className={styles.quizHeader}>
                  <div style={{ flex: 1 }}>
                    <h3 style={{ margin: 0, fontSize: 16, color: 'var(--text)' }}>
                      {quiz.topicName || quiz.pathName} — Quiz
                    </h3>
                    {quiz.topicName && <p style={{ fontSize: 11, color: 'var(--primary)', marginTop: 2 }}>{quiz.pathName}</p>}
                    {quiz.notesUsed?.length > 0 && (
                      <p style={{ fontSize: 11, color: 'var(--text3)', marginTop: 4 }}>
                        Based on: {quiz.notesUsed.map((n) => n.title).join(', ')}
                      </p>
                    )}
                  </div>
                  {quizSubmitted && (
                    <div className={styles.scoreBox} style={{ borderColor: quizScore >= 4 ? 'rgba(0,201,167,0.3)' : quizScore >= 3 ? 'rgba(255,184,76,0.3)' : 'rgba(255,107,107,0.3)' }}>
                      <span className={styles.scoreNum} style={{ color: quizScore >= 4 ? 'var(--teal)' : quizScore >= 3 ? 'var(--amber)' : 'var(--coral)' }}>{quizScore}/{quiz.quiz.length}</span>
                      <span className={styles.scoreLabel}>{Math.round((quizScore / quiz.quiz.length) * 100)}%</span>
                    </div>
                  )}
                  <button className={styles.closeBtn} onClick={closeQuiz}>X</button>
                </div>

                {/* Assessment bar after submit */}
                {quizSubmitted && (
                  <>
                    <div className={styles.assessmentBar}>
                      <div className={styles.assessCorrect} style={{ width: `${Math.round((quizScore / quiz.quiz.length) * 100)}%` }} />
                    </div>
                    <div style={{ padding: '0 24px 8px', display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
                      <span style={{ color: 'var(--teal)' }}>{quizScore} correct</span>
                      <span style={{ color: 'var(--coral)' }}>{quiz.quiz.length - quizScore} wrong</span>
                    </div>
                  </>
                )}

                <div className={styles.quizBody}>
                  {quiz.quiz.map((q, qi) => (
                    <div key={qi} className={styles.quizQuestion}>
                      <div className={styles.qNum} style={quizSubmitted ? { color: quizAnswers[qi] === q.correct ? 'var(--teal)' : 'var(--coral)' } : {}}>
                        {quizSubmitted ? (quizAnswers[qi] === q.correct ? '\u2713' : '\u2717') : ''} Q{qi + 1}
                      </div>
                      <div className={styles.qText}>{q.question}</div>
                      <div className={styles.qOptions}>
                        {q.options.map((opt, oi) => {
                          let optClass = styles.qOption;
                          if (quizSubmitted) {
                            if (oi === q.correct) optClass += ` ${styles.qCorrect}`;
                            else if (quizAnswers[qi] === oi && oi !== q.correct) optClass += ` ${styles.qWrong}`;
                          } else if (quizAnswers[qi] === oi) {
                            optClass += ` ${styles.qSelected}`;
                          }
                          return (
                            <button key={oi} className={optClass} onClick={() => handleSelectAnswer(qi, oi)} disabled={quizSubmitted}>
                              <span className={styles.optLetter}>{String.fromCharCode(65 + oi)}</span>
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                      {quizSubmitted && q.explanation && (
                        <div className={styles.qExplanation}>
                          <strong>{quizAnswers[qi] === q.correct ? 'Correct!' : `Wrong — you picked ${String.fromCharCode(65 + quizAnswers[qi])}.`}</strong> {q.explanation}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                <div className={styles.quizFooter}>
                  {!quizSubmitted ? (
                    <button className={styles.submitQuizBtn} onClick={handleSubmitQuiz}>
                      Submit ({Object.keys(quizAnswers).length}/{quiz.quiz.length})
                    </button>
                  ) : (
                    <div style={{ display: 'flex', gap: 10 }}>
                      <button className={styles.submitQuizBtn} onClick={() => handleStartQuiz(quiz._pathId || activePath?._id, quiz._milestoneId)}>
                        New Quiz (Different Questions)
                      </button>
                      <button className={styles.closeBtn} onClick={closeQuiz}>Close</button>
                    </div>
                  )}
                </div>
              </>
            ) : null}
          </div>
        </div>
      )}
    </AppLayout>
  );
}
