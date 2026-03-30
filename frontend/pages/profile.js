import { useState } from 'react';
import { useRouter } from 'next/router';
import AppLayout from '../components/layout/AppLayout';
import { useAuth } from '../lib/AuthContext';
import API from '../lib/api';
import toast from 'react-hot-toast';
import styles from '../styles/Profile.module.css';

const SUBJECTS = ['Computer Science', 'Mathematics', 'Physics', 'English', 'Statistics'];
const TAG_CLS  = ['tagCs', 'tagMath', 'tagPhy', 'tagEng', 'tagStat'];

export default function ProfilePage() {
  const { user, setUser, logout } = useAuth();
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name: user?.name || '', programme: user?.programme || '' });
  const [saving, setSaving] = useState(false);

  const initials = user?.name
    ? user.name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
    : 'CC';

  const handleSave = async () => {
    try {
      setSaving(true);
      const { data } = await API.put('/auth/profile', form);
      setUser(data);
      toast.success('Profile updated!');
      setEditing(false);
    } catch {
      toast.error('Could not save — check connection');
    } finally { setSaving(false); }
  };

  const handleLogout = () => { logout(); router.push('/login'); };

  return (
    <AppLayout>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontFamily: "'DM Serif Display', serif", fontSize: 26, color: 'var(--text)' }}>My Profile</h1>
        <p style={{ fontSize: 13, color: 'var(--text3)', marginTop: 5 }}>Manage your academic identity</p>
      </div>

      <div className={styles.grid}>
        {/* Left column */}
        <div>
          <div className={styles.profileCard}>
            <div className={styles.banner} />
            <div className={styles.body}>
              <div className={styles.avatar}>{initials}</div>
              <div className={styles.name}>{user?.name || 'Student'}</div>
              <div className={styles.email}>{user?.email || 'student@university.edu'}</div>
              <div className={styles.statsGrid}>
                {[['47', 'Notes'], ['24', 'Done'], ['3', 'Groups'], ['63h', 'Studied']].map(([v, l]) => (
                  <div key={l} className={styles.pStat}>
                    <div className={styles.pStatVal}>{v}</div>
                    <div className={styles.pStatLabel}>{l}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className={styles.card} style={{ marginTop: 14 }}>
            <div className={styles.sectionHead}>Subjects</div>
            <div className={styles.badgeRow}>
              {SUBJECTS.map((s, i) => (
                <span key={s} className={`${styles.badge} ${styles[TAG_CLS[i]]}`}>{s}</span>
              ))}
            </div>
          </div>
        </div>

        {/* Right column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className={styles.card}>
            <div className={styles.sectionHead}>Account Details</div>
            {editing ? (
              <>
                <div className={styles.fGroup}>
                  <label className={styles.fLabel}>Full Name</label>
                  <input className={styles.fInput} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </div>
                <div className={styles.fGroup}>
                  <label className={styles.fLabel}>Programme</label>
                  <input className={styles.fInput} value={form.programme} onChange={(e) => setForm({ ...form, programme: e.target.value })} placeholder="e.g. B.Tech Computer Science" />
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button className={styles.btnPrimary} onClick={handleSave} disabled={saving}>{saving ? 'Saving…' : 'Save Changes'}</button>
                  <button className={styles.btnGhost} onClick={() => setEditing(false)}>Cancel</button>
                </div>
              </>
            ) : (
              <>
                {[
                  ['Full Name',    user?.name || 'Student'],
                  ['Email',        user?.email || 'student@university.edu'],
                  ['Student ID',   'CS-2022-0471'],
                  ['Programme',    user?.programme || 'B.Tech Computer Science'],
                  ['Year',         'Year 3, Semester 6'],
                  ['Member Since', 'August 2022'],
                ].map(([k, v]) => (
                  <div key={k} className={styles.infoRow}>
                    <span className={styles.infoKey}>{k}</span>
                    <span className={styles.infoVal}>{v}</span>
                  </div>
                ))}
                <div style={{ height: 1, background: 'var(--border)', margin: '14px 0 12px' }} />
                <button className={styles.btnGhost} onClick={() => setEditing(true)}>Edit Profile</button>
              </>
            )}
          </div>

          <div className={styles.card}>
            <div className={styles.sectionHead}>Security</div>
            <div className={styles.infoRow}>
              <span className={styles.infoKey}>Authentication</span>
              <span className={styles.infoVal} style={{ color: 'var(--teal)' }}>JWT · Active</span>
            </div>
            <div className={styles.infoRow} style={{ borderBottom: 'none' }}>
              <span className={styles.infoKey}>Password</span>
              <span className={styles.infoVal}>bcrypt hashed</span>
            </div>
            <div style={{ height: 1, background: 'var(--border)', margin: '14px 0 12px' }} />
            <button className={styles.btnGhost} style={{ marginBottom: 8 }} onClick={() => toast('Change password coming soon')}>Change Password</button>
            <button className={styles.btnDanger} onClick={handleLogout}>Logout</button>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
