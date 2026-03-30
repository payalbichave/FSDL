import { useState, useEffect } from 'react';
import AppLayout from '../components/layout/AppLayout';
import { fetchTasks, createTask, updateTask, deleteTask } from '../lib/api';
import toast from 'react-hot-toast';
import styles from '../styles/Tasks.module.css';

const DEMO = [
  { _id: 't1', title: 'Submit OS Assignment 4',          priority: 'high',   status: 'pending',   deadline: '2026-04-01' },
  { _id: 't2', title: 'Revise Linear Algebra Ch. 6–8',   priority: 'medium', status: 'pending',   deadline: '2026-04-03' },
  { _id: 't3', title: 'Group project: ML model training', priority: 'high',   status: 'pending',   deadline: '2026-04-05' },
  { _id: 't4', title: 'Read Quantum Mechanics Ch. 10',   priority: 'low',    status: 'pending',   deadline: '2026-04-07' },
  { _id: 't5', title: 'DSA Assignment 3',                priority: 'high',   status: 'completed', deadline: '2026-03-29' },
  { _id: 't6', title: 'Mid-sem practicals',              priority: 'medium', status: 'completed', deadline: '2026-03-28' },
  { _id: 't7', title: 'Submit English report',           priority: 'low',    status: 'completed', deadline: '2026-03-27' },
];

const PILL = { high: styles.pillHigh, medium: styles.pillMed, low: styles.pillLow };

export default function TasksPage() {
  const [tasks, setTasks]   = useState(DEMO);
  const [form, setForm]     = useState({ title: '', priority: 'high', deadline: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchTasks()
      .then((res) => { if (res.data.length) setTasks(res.data); })
      .catch(() => {});
  }, []);

  const pending   = tasks.filter((t) => t.status === 'pending');
  const completed = tasks.filter((t) => t.status === 'completed');
  const doneCount = completed.length;
  const pct       = Math.round((doneCount / tasks.length) * 100) || 0;

  const toggle = async (task) => {
    const next = task.status === 'pending' ? 'completed' : 'pending';
    setTasks((prev) => prev.map((t) => t._id === task._id ? { ...t, status: next } : t));
    try { await updateTask(task._id, { status: next }); }
    catch { setTasks((prev) => prev.map((t) => t._id === task._id ? { ...t, status: task.status } : t)); }
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return toast.error('Title is required');
    const optimistic = { _id: Date.now().toString(), ...form, status: 'pending' };
    setTasks((prev) => [optimistic, ...prev]);
    setForm({ title: '', priority: 'high', deadline: '' });
    try {
      setSaving(true);
      const { data } = await createTask(form);
      setTasks((prev) => prev.map((t) => t._id === optimistic._id ? data : t));
      toast.success('Task added!');
    } catch {
      setTasks((prev) => prev.filter((t) => t._id !== optimistic._id));
      toast.error('Could not save task');
    } finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    setTasks((prev) => prev.filter((t) => t._id !== id));
    try { await deleteTask(id); }
    catch { toast.error('Delete failed'); }
  };

  const TaskItem = ({ task }) => (
    <div className={`${styles.taskItem} ${task.status === 'completed' ? styles.done : ''}`}>
      <div className={styles.taskCheck}>
        <div
          className={`${styles.checkBox} ${task.status === 'completed' ? styles.checked : ''}`}
          onClick={() => toggle(task)}
        >
          {task.status === 'completed' ? '✓' : ''}
        </div>
        <div style={{ flex: 1 }}>
          <div className={styles.taskTitle} style={task.status === 'completed' ? { textDecoration: 'line-through', color: 'var(--text3)' } : {}}>
            {task.title}
          </div>
          <div className={styles.taskMeta}>
            <span className={`${styles.pill} ${PILL[task.priority]}`}>{task.priority}</span>
            {task.deadline && <span className={styles.due}>📅 {new Date(task.deadline).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span>}
            <button onClick={() => handleDelete(task._id)} style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--coral)', fontSize: 11 }}>✕</button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <AppLayout>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontFamily: "'DM Serif Display', serif", fontSize: 26, color: 'var(--text)' }}>Task Manager</h1>
        <p style={{ fontSize: 13, color: 'var(--text3)', marginTop: 5 }}>{pending.length} pending · {doneCount} completed</p>
      </div>

      <div className={styles.layout}>
        {/* Columns */}
        <div className={styles.columns}>
          <div>
            <div className={styles.colHeader}>
              <span className={styles.colTitle}>Pending</span>
              <span className={styles.colCount}>{pending.length}</span>
            </div>
            {pending.map((t) => <TaskItem key={t._id} task={t} />)}
            {pending.length === 0 && <div style={{ textAlign: 'center', padding: '24px 0', color: 'var(--text3)', fontSize: 12 }}>All caught up! 🎉</div>}
          </div>
          <div>
            <div className={styles.colHeader}>
              <span className={styles.colTitle}>Completed</span>
              <span className={styles.colCount}>{doneCount}</span>
            </div>
            {completed.map((t) => <TaskItem key={t._id} task={t} />)}
          </div>
        </div>

        {/* Sidebar */}
        <div>
          <div className={styles.addForm}>
            <div className={styles.formTitle}>+ New Task</div>
            <form onSubmit={handleAdd}>
              <div className={styles.fGroup}>
                <label className={styles.fLabel}>Task Title</label>
                <input className={styles.fInput} placeholder="e.g. Revise Chapter 5…" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </div>
              <div className={styles.fGroup}>
                <label className={styles.fLabel}>Priority</label>
                <select className={styles.fInput} value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>
              <div className={styles.fGroup}>
                <label className={styles.fLabel}>Deadline</label>
                <input className={styles.fInput} type="date" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} />
              </div>
              <button className={styles.addBtn} type="submit" disabled={saving}>{saving ? 'Saving…' : 'Add Task'}</button>
            </form>
          </div>

          <div className={styles.progressCard} style={{ marginTop: 14 }}>
            <div className={styles.fLabel}>Progress</div>
            <div style={{ fontSize: 24, fontWeight: 600, color: 'var(--text)', marginTop: 4 }}>{pct}%</div>
            <div style={{ fontSize: 11, color: 'var(--text3)', margin: '2px 0 10px' }}>{doneCount} of {tasks.length} tasks done</div>
            <div style={{ background: 'var(--card2)', borderRadius: 4, height: 6, overflow: 'hidden' }}>
              <div style={{ background: 'linear-gradient(90deg,var(--accent),var(--teal))', width: `${pct}%`, height: '100%', borderRadius: 4, transition: 'width 0.4s' }} />
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
