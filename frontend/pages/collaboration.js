import { useState, useEffect, useRef } from 'react';
import AppLayout from '../components/layout/AppLayout';
import { fetchGroups, createGroup, deleteGroup, joinGroup, leaveGroup, sendMessage, shareNote, unshareNote, fetchNotes } from '../lib/api';
import { useAuth } from '../lib/AuthContext';
import toast from 'react-hot-toast';
import styles from '../styles/Collab.module.css';

const COLORS = ['#4F8EF7', '#9B6BFF', '#00C9A7', '#FF6B6B', '#FFB84C'];

function initials(name) {
  if (!name) return '??';
  return name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);
}

export default function CollabPage() {
  const { user } = useAuth();
  const [groups, setGroups]         = useState([]);
  const [active, setActive]         = useState(null);
  const [msgText, setMsgText]       = useState('');
  const [newGroup, setNewGroup]     = useState('');
  const [joinCode, setJoinCode]     = useState('');
  const [showJoin, setShowJoin]     = useState(false);
  const [showShare, setShowShare]   = useState(false);
  const [myNotes, setMyNotes]       = useState([]);
  const [showInfo, setShowInfo]     = useState(false);
  const msgEnd                      = useRef(null);

  const loadGroups = () => {
    fetchGroups()
      .then((res) => {
        setGroups(res.data);
        // refresh active group data if one is selected
        if (active) {
          const updated = res.data.find((g) => g._id === active._id);
          if (updated) setActive(updated);
          else setActive(res.data[0] || null);
        } else if (res.data.length) {
          setActive(res.data[0]);
        }
      })
      .catch(() => {});
  };

  useEffect(() => { loadGroups(); }, []);
  useEffect(() => { msgEnd.current?.scrollIntoView({ behavior: 'smooth' }); }, [active]);

  const handleCreateGroup = async () => {
    if (!newGroup.trim()) return;
    try {
      const { data } = await createGroup({ name: newGroup });
      setGroups((prev) => [data, ...prev]);
      setActive(data);
      toast.success(`Group created! Invite code: ${data.inviteCode}`);
    } catch {
      toast.error('Could not create group');
    }
    setNewGroup('');
  };

  const handleJoinGroup = async () => {
    if (!joinCode.trim()) return;
    try {
      const { data } = await joinGroup({ inviteCode: joinCode.trim() });
      // add to list if not already there
      setGroups((prev) => prev.some((g) => g._id === data._id) ? prev : [data, ...prev]);
      setActive(data);
      toast.success(`Joined "${data.name}"!`);
      setJoinCode('');
      setShowJoin(false);
      loadGroups();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid invite code');
    }
  };

  const handleDeleteGroup = async (gid) => {
    if (!confirm('Delete this group permanently?')) return;
    try {
      await deleteGroup(gid);
      setGroups((prev) => prev.filter((g) => g._id !== gid));
      if (active?._id === gid) setActive(groups.find((g) => g._id !== gid) || null);
      toast.success('Group deleted');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not delete group');
    }
  };

  const handleLeaveGroup = async (gid) => {
    if (!confirm('Leave this group?')) return;
    try {
      await leaveGroup(gid);
      setGroups((prev) => prev.filter((g) => g._id !== gid));
      if (active?._id === gid) setActive(groups.find((g) => g._id !== gid) || null);
      toast.success('Left the group');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not leave group');
    }
  };

  const handleSend = async () => {
    if (!active || !msgText.trim()) return;
    const msg = { _id: Date.now().toString(), sender: { _id: user?._id, name: user?.name || 'Me' }, text: msgText, mine: true };
    const updated = { ...active, messages: [...(active?.messages || []), msg] };
    setActive(updated);
    setGroups((prev) => prev.map((g) => g._id === active?._id ? updated : g));
    setMsgText('');
    try { await sendMessage(active._id, { text: msgText }); }
    catch { toast.error('Could not send message'); }
  };

  const handleCopyCode = () => {
    if (!active?.inviteCode) return;
    navigator.clipboard.writeText(active.inviteCode);
    toast.success('Invite code copied!');
  };

  const openShareNotes = async () => {
    try {
      const { data } = await fetchNotes({});
      setMyNotes(data || []);
    } catch { setMyNotes([]); }
    setShowShare(true);
  };

  const handleShareNote = async (noteId) => {
    if (!active) return;
    try {
      const { data } = await shareNote(active._id, { noteId });
      setActive(data);
      setGroups((prev) => prev.map((g) => g._id === data._id ? data : g));
      toast.success('Note shared!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not share note');
    }
  };

  const handleUnshareNote = async (noteId) => {
    if (!active) return;
    try {
      const { data } = await unshareNote(active._id, noteId);
      setActive(data);
      setGroups((prev) => prev.map((g) => g._id === data._id ? data : g));
      toast.success('Note removed from group');
    } catch {
      toast.error('Could not remove note');
    }
  };

  const isCreator = active?.creator?._id === user?._id || active?.creator === user?._id;

  return (
    <AppLayout>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: 26, color: 'var(--text)' }}>Collaboration</h1>
        <p style={{ fontSize: 13, color: 'var(--text3)', marginTop: 5 }}>{groups.length} active study groups</p>
      </div>

      <div className={styles.grid}>
        {/* Left panel */}
        <div>
          <div className={styles.panelHeader}>
            <span className={styles.panelLabel}>Your Groups</span>
            <div style={{ display: 'flex', gap: 6 }}>
              <input className={styles.miniInput} placeholder="New group…" value={newGroup} onChange={(e) => setNewGroup(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleCreateGroup()} />
              <button className={styles.miniBtn} onClick={handleCreateGroup} title="Create group">+</button>
            </div>
          </div>

          {/* Join group toggle */}
          <div style={{ marginBottom: 10 }}>
            {!showJoin ? (
              <button className={styles.joinToggle} onClick={() => setShowJoin(true)}>Join with invite code</button>
            ) : (
              <div style={{ display: 'flex', gap: 6 }}>
                <input className={styles.miniInput} style={{ width: '100%', textTransform: 'uppercase', letterSpacing: '0.15em' }} placeholder="Enter code…" value={joinCode} onChange={(e) => setJoinCode(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleJoinGroup()} maxLength={6} />
                <button className={styles.miniBtn} onClick={handleJoinGroup}>Join</button>
                <button className={styles.miniBtnGhost} onClick={() => { setShowJoin(false); setJoinCode(''); }}>X</button>
              </div>
            )}
          </div>

          <div className={styles.groupList}>
            {groups.map((g) => (
              <div key={g._id} className={`${styles.groupItem} ${active?._id === g._id ? styles.groupActive : ''}`} onClick={() => { setActive(g); setShowInfo(false); }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div className={styles.groupName}>{g.name}</div>
                  <div className={styles.groupActions}>
                    {(g.creator?._id === user?._id || g.creator === user?._id) ? (
                      <button className={styles.actionBtn} onClick={(e) => { e.stopPropagation(); handleDeleteGroup(g._id); }} title="Delete group">x</button>
                    ) : (
                      <button className={styles.actionBtn} onClick={(e) => { e.stopPropagation(); handleLeaveGroup(g._id); }} title="Leave group">-</button>
                    )}
                  </div>
                </div>
                <div className={styles.groupSub}>{g.members?.length || 0} members</div>
                <div className={styles.memberRow}>
                  {(g.members || []).slice(0, 4).map((m, i) => (
                    <div key={m._id || i} className={styles.memberAv} style={{ background: COLORS[i % COLORS.length] }}>{initials(m.name)}</div>
                  ))}
                  {(g.members?.length || 0) > 4 && <div className={styles.memberAv} style={{ background: '#5C789F' }}>+{g.members.length - 4}</div>}
                </div>
              </div>
            ))}
            {groups.length === 0 && <div style={{ fontSize: 12, color: 'var(--text3)', padding: '12px 0' }}>No groups yet. Create one or join with an invite code.</div>}
          </div>

          <div style={{ height: 1, background: 'var(--border)', margin: '16px 0' }} />

          {/* Shared Notes */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <div className={styles.panelLabel}>Shared Notes</div>
            {active && <button className={styles.shareBtn} onClick={openShareNotes}>+ Share</button>}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
            {active?.notes?.length > 0 ? active.notes.map((n) => (
              <div key={n._id} className={styles.sharedCard}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontSize: 12.5, fontWeight: 500, color: 'var(--text)' }}>{n.title}</div>
                    <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 2 }}>{n.subject}</div>
                  </div>
                  <button className={styles.actionBtn} onClick={() => handleUnshareNote(n._id)} title="Remove from group">x</button>
                </div>
              </div>
            )) : (
              <div style={{ fontSize: 12, color: 'var(--text3)', padding: '8px 0' }}>No shared notes yet</div>
            )}
          </div>
        </div>

        {/* Chat area */}
        <div className={styles.chatArea}>
          <div className={styles.chatHeader}>
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div className={styles.chatTitle}>{active?.name || 'Select a group'}</div>
                {active && (
                  <button className={styles.infoBtn} onClick={() => setShowInfo(!showInfo)} title="Group info">i</button>
                )}
              </div>
              <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 2 }}>
                {(active?.members || []).length} members
              </div>
            </div>
          </div>

          {/* Group info panel */}
          {showInfo && active && (
            <div className={styles.infoPanel}>
              <div className={styles.infoRow}>
                <span className={styles.infoLabel}>Invite Code</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <code className={styles.codeBox}>{active.inviteCode}</code>
                  <button className={styles.copyBtn} onClick={handleCopyCode}>Copy</button>
                </div>
              </div>
              <div className={styles.infoRow}>
                <span className={styles.infoLabel}>Members ({active.members?.length})</span>
                <div className={styles.memberList}>
                  {(active.members || []).map((m, i) => (
                    <div key={m._id || i} className={styles.memberTag}>
                      <div className={styles.memberDot} style={{ background: COLORS[i % COLORS.length] }} />
                      {m.name || m.email || 'Unknown'}
                      {(m._id === active.creator?._id || m._id === active.creator) && <span className={styles.creatorBadge}>Creator</span>}
                    </div>
                  ))}
                </div>
              </div>
              {isCreator && (
                <button className={styles.dangerBtn} onClick={() => handleDeleteGroup(active._id)}>Delete Group</button>
              )}
              {!isCreator && (
                <button className={styles.dangerBtn} onClick={() => handleLeaveGroup(active._id)}>Leave Group</button>
              )}
            </div>
          )}

          <div className={styles.msgs}>
            {(active?.messages || []).map((m) => (
              <div key={m._id} className={`${styles.msg} ${(m.mine || m.sender?._id === user?._id) ? styles.mine : ''}`}>
                <div className={styles.msgAv} style={{ background: (m.mine || m.sender?._id === user?._id) ? '#4F8EF7' : COLORS[1] }}>{initials(m.sender?.name || 'U')}</div>
                <div>
                  {!(m.mine || m.sender?._id === user?._id) && <div className={styles.msgName}>{m.sender?.name || m.sender}</div>}
                  <div className={styles.bubble}>{m.text}</div>
                </div>
              </div>
            ))}
            <div ref={msgEnd} />
          </div>

          <div className={styles.chatInput}>
            <input
              placeholder={active ? 'Send a message…' : 'Select a group to start chatting'}
              value={msgText}
              onChange={(e) => setMsgText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              disabled={!active}
            />
            <button onClick={handleSend} disabled={!active}>Send</button>
          </div>
        </div>
      </div>

      {/* Share note modal */}
      {showShare && (
        <div className={styles.modalOverlay} onClick={() => setShowShare(false)}>
          <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ margin: 0, fontSize: 16, color: 'var(--text)' }}>Share a Note</h3>
              <button className={styles.actionBtn} onClick={() => setShowShare(false)}>x</button>
            </div>
            {myNotes.length === 0 ? (
              <p style={{ fontSize: 13, color: 'var(--text3)' }}>You have no notes to share. Upload one first.</p>
            ) : (
              <div className={styles.notePickList}>
                {myNotes.map((n) => {
                  const alreadyShared = active?.notes?.some((sn) => sn._id === n._id);
                  return (
                    <div key={n._id} className={styles.notePickItem}>
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text)' }}>{n.title}</div>
                        <div style={{ fontSize: 11, color: 'var(--text3)' }}>{n.subject}</div>
                      </div>
                      {alreadyShared ? (
                        <span style={{ fontSize: 11, color: 'var(--text3)' }}>Shared</span>
                      ) : (
                        <button className={styles.miniBtn} onClick={() => handleShareNote(n._id)}>Share</button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </AppLayout>
  );
}
