import { useState, useEffect, useRef } from 'react';
import AppLayout from '../components/layout/AppLayout';
import { fetchGroups, createGroup, sendMessage } from '../lib/api';
import toast from 'react-hot-toast';
import styles from '../styles/Collab.module.css';

const COLORS = ['#4F8EF7', '#9B6BFF', '#00C9A7', '#FF6B6B', '#FFB84C'];

const DEMO_GROUPS = [
  {
    _id: 'g1', name: 'ML Study Crew', online: 2,
    members: [{ name: 'Aryan Kumar' }, { name: 'Siddharth Rao' }, { name: 'Priya Mehta' }, { name: 'Neha Khan' }],
    messages: [
      { _id: 'm1', sender: { name: 'Siddharth' }, text: 'Hey team! I uploaded the neural network notes from yesterday's lecture 📄' },
      { _id: 'm2', sender: { name: 'Priya' },     text: 'Thanks Sid! Did anyone understand the backpropagation section?' },
      { _id: 'm3', sender: { name: 'Me' },        text: 'Yeah it was tricky. I made a summary — sharing it now', mine: true },
      { _id: 'm4', sender: { name: 'Neha' },      text: 'Can someone share the practice problems from Ch.7?' },
    ],
  },
  {
    _id: 'g2', name: 'DSA Prep Squad', online: 1,
    members: [{ name: 'Aryan Kumar' }, { name: 'Varun R' }, { name: 'Priya R' }, { name: 'A' }, { name: 'B' }, { name: 'C' }],
    messages: [{ _id: 'm5', sender: { name: 'Varun' }, text: 'Anyone solved the Dijkstra problem from last sheet?' }],
  },
  {
    _id: 'g3', name: 'Quantum Physics', online: 0,
    members: [{ name: 'Aryan Kumar' }, { name: 'Aisha S' }, { name: 'Mohit K' }],
    messages: [{ _id: 'm6', sender: { name: 'Aisha' }, text: 'I uploaded the wave function notes!' }],
  },
];

const SHARED = [
  { title: 'ML Algorithms Summary',  by: 'Siddharth Rao', date: 'Mar 29' },
  { title: 'Dijkstra Step-by-Step',  by: 'Priya Mehta',   date: 'Mar 28' },
];

function initials(name) { return name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2); }

export default function CollabPage() {
  const [groups, setGroups]     = useState(DEMO_GROUPS);
  const [active, setActive]     = useState(DEMO_GROUPS[0]);
  const [msgText, setMsgText]   = useState('');
  const [newGroup, setNewGroup] = useState('');
  const msgEnd                  = useRef(null);

  useEffect(() => {
    fetchGroups()
      .then((res) => { if (res.data.length) { setGroups(res.data); setActive(res.data[0]); } })
      .catch(() => {});
  }, []);

  useEffect(() => { msgEnd.current?.scrollIntoView({ behavior: 'smooth' }); }, [active]);

  const handleSend = async () => {
    if (!msgText.trim()) return;
    const msg = { _id: Date.now().toString(), sender: { name: 'Me' }, text: msgText, mine: true };
    const updated = { ...active, messages: [...active.messages, msg] };
    setActive(updated);
    setGroups((prev) => prev.map((g) => g._id === active._id ? updated : g));
    setMsgText('');
    try { await sendMessage(active._id, { text: msgText }); }
    catch { /* demo mode — silent fail */ }
  };

  const handleCreateGroup = async () => {
    if (!newGroup.trim()) return;
    try {
      const { data } = await createGroup({ name: newGroup });
      setGroups((prev) => [data, ...prev]);
      setActive(data);
      toast.success('Group created!');
    } catch {
      const demo = { _id: Date.now().toString(), name: newGroup, online: 0, members: [{ name: 'Aryan Kumar' }], messages: [] };
      setGroups((prev) => [demo, ...prev]);
      setActive(demo);
      toast.success('Group created!');
    }
    setNewGroup('');
  };

  return (
    <AppLayout>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontFamily: "'DM Serif Display', serif", fontSize: 26, color: 'var(--text)' }}>Collaboration</h1>
        <p style={{ fontSize: 13, color: 'var(--text3)', marginTop: 5 }}>{groups.length} active study groups</p>
      </div>

      <div className={styles.grid}>
        {/* Left panel */}
        <div>
          <div className={styles.panelHeader}>
            <span className={styles.panelLabel}>Your Groups</span>
            <div style={{ display: 'flex', gap: 6 }}>
              <input className={styles.miniInput} placeholder="New group name…" value={newGroup} onChange={(e) => setNewGroup(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleCreateGroup()} />
              <button className={styles.miniBtn} onClick={handleCreateGroup}>+</button>
            </div>
          </div>

          <div className={styles.groupList}>
            {groups.map((g, gi) => (
              <div key={g._id} className={`${styles.groupItem} ${active._id === g._id ? styles.groupActive : ''}`} onClick={() => setActive(g)}>
                <div className={styles.groupName}>{g.name}</div>
                <div className={styles.groupSub}>{g.members.length} members · {g.online || 0} online</div>
                <div className={styles.memberRow}>
                  {g.members.slice(0, 4).map((m, i) => (
                    <div key={i} className={styles.memberAv} style={{ background: COLORS[i % COLORS.length] }}>{initials(m.name)}</div>
                  ))}
                  {g.members.length > 4 && <div className={styles.memberAv} style={{ background: '#5C789F' }}>+{g.members.length - 4}</div>}
                </div>
              </div>
            ))}
          </div>

          <div style={{ height: 1, background: 'var(--border)', margin: '16px 0' }} />

          <div className={styles.panelLabel} style={{ marginBottom: 10 }}>Shared Notes</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
            {SHARED.map((s, i) => (
              <div key={i} className={styles.sharedCard}>
                <div style={{ fontSize: 12.5, fontWeight: 500, color: 'var(--text)' }}>{s.title}</div>
                <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 2 }}>Shared by {s.by} · {s.date}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Chat */}
        <div className={styles.chatArea}>
          <div className={styles.chatHeader}>
            <div>
              <div className={styles.chatTitle}>{active.name}</div>
              <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 2, display: 'flex', alignItems: 'center', gap: 5 }}>
                <div style={{ width: 6, height: 6, borderRadius: '50%', background: active.online > 0 ? 'var(--teal)' : 'var(--text3)' }} />
                {active.members.length} members · {active.online || 0} online
              </div>
            </div>
          </div>

          <div className={styles.msgs}>
            {active.messages.map((m) => (
              <div key={m._id} className={`${styles.msg} ${m.mine ? styles.mine : ''}`}>
                <div className={styles.msgAv} style={{ background: m.mine ? '#4F8EF7' : COLORS[1] }}>{initials(m.sender.name)}</div>
                <div>
                  {!m.mine && <div className={styles.msgName}>{m.sender.name}</div>}
                  <div className={styles.bubble}>{m.text}</div>
                </div>
              </div>
            ))}
            <div ref={msgEnd} />
          </div>

          <div className={styles.chatInput}>
            <input
              placeholder="Send a message…"
              value={msgText}
              onChange={(e) => setMsgText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            />
            <button onClick={handleSend}>Send</button>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
