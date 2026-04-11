import { useState, useEffect, useRef, useCallback } from 'react';
import AppLayout from '../components/layout/AppLayout';
import { logStudySession, fetchStudyStats } from '../lib/api';
import toast from 'react-hot-toast';
import styles from '../styles/StudyTimer.module.css';

const SUBJECTS = ['General', 'Computer Science', 'Mathematics', 'Physics', 'English', 'Statistics'];
const PRESETS = [
  { label: 'Pomodoro', work: 25, break: 5 },
  { label: 'Long Focus', work: 50, break: 10 },
  { label: 'Quick Sprint', work: 15, break: 3 },
];

function formatTime(secs) {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function StudyTimerPage() {
  const [preset, setPreset] = useState(0);
  const [subject, setSubject] = useState('General');
  const [timeLeft, setTimeLeft] = useState(PRESETS[0].work * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [isBreak, setIsBreak] = useState(false);
  const [sessionsToday, setSessionsToday] = useState(0);
  const [stats, setStats] = useState(null);
  const intervalRef = useRef(null);
  const heatmapRef = useRef(null);
  const chartRef = useRef(null);

  useEffect(() => {
    fetchStudyStats().then((r) => setStats(r.data)).catch(() => {});
  }, []);

  // Heatmap chart
  useEffect(() => {
    if (!stats || typeof window === 'undefined' || !heatmapRef.current) return;
    import('chart.js').then(({ Chart, registerables }) => {
      Chart.register(...registerables);
      if (chartRef.current) chartRef.current.destroy();

      const labels = stats.dailyData.map((d) => {
        const date = new Date(d._id);
        return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
      });

      chartRef.current = new Chart(heatmapRef.current, {
        type: 'bar',
        data: {
          labels,
          datasets: [{
            label: 'Minutes',
            data: stats.dailyData.map((d) => d.minutes),
            backgroundColor: stats.dailyData.map((d) => {
              if (d.minutes >= 120) return 'rgba(0,201,167,0.8)';
              if (d.minutes >= 60) return 'rgba(167,49,33,0.7)';
              if (d.minutes >= 30) return 'rgba(155,107,255,0.6)';
              return 'rgba(255,184,76,0.5)';
            }),
            borderRadius: 4,
            borderSkipped: false,
          }],
        },
        options: {
          responsive: true, maintainAspectRatio: false,
          plugins: { legend: { display: false }, tooltip: { backgroundColor: '#0F1E35', titleColor: '#97AECB', bodyColor: '#E8F0FE' } },
          scales: {
            x: { grid: { display: false }, ticks: { color: '#5C789F', font: { size: 10 }, maxRotation: 45 } },
            y: { grid: { color: 'rgba(167,49,33,0.06)' }, ticks: { color: '#5C789F', font: { size: 10 } } },
          },
        },
      });
    });
    return () => chartRef.current?.destroy();
  }, [stats]);

  const startTimer = useCallback(() => {
    setIsRunning(true);
    intervalRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(intervalRef.current);
          setIsRunning(false);
          if (!isBreak) {
            // Work session done — log it
            const duration = PRESETS[preset].work;
            logStudySession({ subject, duration, type: 'pomodoro' })
              .then(() => {
                setSessionsToday((p) => p + 1);
                fetchStudyStats().then((r) => setStats(r.data)).catch(() => {});
              })
              .catch(() => {});
            toast.success(`Session complete! ${duration} minutes logged.`);
            setIsBreak(true);
            return PRESETS[preset].break * 60;
          } else {
            toast('Break over! Ready for another session?');
            setIsBreak(false);
            return PRESETS[preset].work * 60;
          }
        }
        return prev - 1;
      });
    }, 1000);
  }, [isBreak, preset, subject]);

  const pauseTimer = () => {
    clearInterval(intervalRef.current);
    setIsRunning(false);
  };

  const resetTimer = () => {
    clearInterval(intervalRef.current);
    setIsRunning(false);
    setIsBreak(false);
    setTimeLeft(PRESETS[preset].work * 60);
  };

  const changePreset = (idx) => {
    if (isRunning) return;
    setPreset(idx);
    setIsBreak(false);
    setTimeLeft(PRESETS[idx].work * 60);
  };

  useEffect(() => {
    return () => clearInterval(intervalRef.current);
  }, []);

  const totalTime = isBreak ? PRESETS[preset].break * 60 : PRESETS[preset].work * 60;
  const progress = ((totalTime - timeLeft) / totalTime) * 100;
  const circumference = 2 * Math.PI * 120;
  const dashOffset = circumference - (progress / 100) * circumference;

  return (
    <AppLayout>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28 }}>
        <div>
          <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: 26, color: 'var(--text)' }}>Study Timer</h1>
          <p style={{ fontSize: 13, color: 'var(--text3)', marginTop: 5 }}>
            Pomodoro technique · {sessionsToday} sessions today
          </p>
        </div>
      </div>

      <div className={styles.layout}>
        {/* Timer */}
        <div className={styles.timerCard}>
          <div className={styles.presets}>
            {PRESETS.map((p, i) => (
              <button key={i} className={`${styles.presetBtn} ${preset === i ? styles.presetActive : ''}`}
                onClick={() => changePreset(i)} disabled={isRunning}>
                {p.label} ({p.work}m)
              </button>
            ))}
          </div>

          <select className={styles.subjectSelect} value={subject} onChange={(e) => setSubject(e.target.value)} disabled={isRunning}>
            {SUBJECTS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>

          <div className={styles.timerRing}>
            <svg width="260" height="260" viewBox="0 0 260 260">
              <circle cx="130" cy="130" r="120" fill="none" stroke="var(--border)" strokeWidth="6" />
              <circle cx="130" cy="130" r="120" fill="none"
                stroke={isBreak ? 'var(--teal)' : 'var(--primary)'}
                strokeWidth="6" strokeLinecap="round"
                strokeDasharray={circumference} strokeDashoffset={dashOffset}
                transform="rotate(-90 130 130)"
                style={{ transition: 'stroke-dashoffset 1s linear' }} />
            </svg>
            <div className={styles.timerText}>
              <div className={styles.time}>{formatTime(timeLeft)}</div>
              <div className={styles.mode}>{isBreak ? 'Break Time' : 'Focus Time'}</div>
            </div>
          </div>

          <div className={styles.controls}>
            {!isRunning ? (
              <button className={styles.startBtn} onClick={startTimer}>
                {timeLeft < totalTime ? 'Resume' : 'Start'}
              </button>
            ) : (
              <button className={styles.pauseBtn} onClick={pauseTimer}>Pause</button>
            )}
            <button className={styles.resetBtn} onClick={resetTimer}>Reset</button>
          </div>
        </div>

        {/* Stats */}
        <div className={styles.statsPanel}>
          {stats && (
            <>
              <div className={styles.statsGrid}>
                <div className={styles.statBox}>
                  <div className={styles.statValue}>{Math.round(stats.todayMinutes)}</div>
                  <div className={styles.statLabel}>Today (min)</div>
                </div>
                <div className={styles.statBox}>
                  <div className={styles.statValue}>{Math.round(stats.weekMinutes)}</div>
                  <div className={styles.statLabel}>This Week</div>
                </div>
                <div className={styles.statBox}>
                  <div className={styles.statValue}>{stats.streak}</div>
                  <div className={styles.statLabel}>Day Streak</div>
                </div>
                <div className={styles.statBox}>
                  <div className={styles.statValue}>{stats.avgDaily}</div>
                  <div className={styles.statLabel}>Avg/Day</div>
                </div>
              </div>

              <div className={styles.chartCard}>
                <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text)', marginBottom: 10 }}>Last 30 Days</div>
                <div style={{ height: 160, position: 'relative' }}>
                  {stats.dailyData?.length > 0 ? (
                    <canvas ref={heatmapRef} />
                  ) : (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text3)', fontSize: 12 }}>Complete sessions to see your history</div>
                  )}
                </div>
              </div>

              {stats.subjectBreakdown?.length > 0 && (
                <div className={styles.breakdownCard}>
                  <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text)', marginBottom: 10 }}>By Subject</div>
                  {stats.subjectBreakdown.map((s) => (
                    <div key={s._id} className={styles.breakdownRow}>
                      <span className={styles.breakdownLabel}>{s._id}</span>
                      <div className={styles.breakdownBar}>
                        <div className={styles.breakdownFill} style={{ width: `${Math.min(100, (s.totalMinutes / (stats.totalMinutes || 1)) * 100)}%` }} />
                      </div>
                      <span className={styles.breakdownValue}>{s.totalMinutes}m</span>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
