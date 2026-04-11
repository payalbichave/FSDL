import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import AppLayout from '../components/layout/AppLayout';
import { useAuth } from '../lib/AuthContext';
import API, { fetchDashboard, fetchGroups } from '../lib/api';
import toast from 'react-hot-toast';
import styles from '../styles/Profile.module.css';

const DEPARTMENTS = [
  'Computer Engineering',
  'Information Technology',
  'Computer Science and Engineering',
  'Electronics and Telecommunication Engineering',
  'Electrical Engineering',
  'Mechanical Engineering',
];
const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8];

export default function ProfilePage() {
  const { user, setUser, logout } = useAuth();
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    name: user?.name || '',
    programme: user?.programme || '',
    department: user?.department || '',
    semester: user?.semester || 1,
  });
  const [saving, setSaving] = useState(false);
  const [profileStats, setProfileStats] = useState({ notes: 0, done: 0, groups: 0 });

  useEffect(() => {
    if (user) {
      setForm({
        name: user.name || '',
        programme: user.programme || '',
        department: user.department || '',
        semester: user.semester || 1,
      });
    }
  }, [user]);

  useEffect(() => {
    Promise.all([fetchDashboard(), fetchGroups()])
      .then(([dashRes, groupRes]) => {
        const s = dashRes.data.stats;
        setProfileStats({
          notes: s.totalNotes,
          done: s.completedTasks,
          groups: groupRes.data.length,
        });
      })
      .catch(() => {});
  }, []);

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
        <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: 26, color: 'var(--text)' }}>My Profile</h1>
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
              <div className={styles.email}>{user?.email || 'student@fcrit.ac.in'}</div>
              {user?.department && (
                <div style={{ display: 'flex', gap: 8, marginTop: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 11, padding: '3px 10px', background: 'rgba(167,49,33,0.12)', color: 'var(--primary)', borderRadius: 12 }}>
                    {user.department}
                  </span>
                  <span style={{ fontSize: 11, padding: '3px 10px', background: 'rgba(0,201,167,0.12)', color: 'var(--teal)', borderRadius: 12 }}>
                    Semester {user.semester}
                  </span>
                </div>
              )}
              <div className={styles.statsGrid}>
                {[[String(profileStats.notes), 'Notes'], [String(profileStats.done), 'Done'], [String(profileStats.groups), 'Groups']].map(([v, l]) => (
                  <div key={l} className={styles.pStat}>
                    <div className={styles.pStatVal}>{v}</div>
                    <div className={styles.pStatLabel}>{l}</div>
                  </div>
                ))}
              </div>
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
                  <label className={styles.fLabel}>Department</label>
                  <select className={styles.fInput} value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })}>
                    <option value="">Select department</option>
                    {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
                <div className={styles.fGroup}>
                  <label className={styles.fLabel}>Semester</label>
                  <select className={styles.fInput} value={form.semester} onChange={(e) => setForm({ ...form, semester: parseInt(e.target.value) })}>
                    {SEMESTERS.map((s) => <option key={s} value={s}>Semester {s}</option>)}
                  </select>
                </div>
                <div className={styles.fGroup}>
                  <label className={styles.fLabel}>Programme</label>
                  <input className={styles.fInput} value={form.programme} onChange={(e) => setForm({ ...form, programme: e.target.value })} placeholder="e.g. B.E. Computer Engineering" />
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button className={styles.btnPrimary} onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save Changes'}</button>
                  <button className={styles.btnGhost} onClick={() => setEditing(false)}>Cancel</button>
                </div>
              </>
            ) : (
              <>
                {[
                  ['Full Name',    user?.name || 'Student'],
                  ['Email',        user?.email || 'student@fcrit.ac.in'],
                  ['Department',   user?.department || 'Not set'],
                  ['Semester',     user?.semester ? `Semester ${user.semester}` : 'Not set'],
                  ['Programme',    user?.programme || 'Not set'],
                  ['Member Since', user?.createdAt ? new Date(user.createdAt).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) : '-'],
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
              <span className={styles.infoVal} style={{ color: 'var(--teal)' }}>JWT - Active</span>
            </div>
            <div className={styles.infoRow} style={{ borderBottom: 'none' }}>
              <span className={styles.infoKey}>Password</span>
              <span className={styles.infoVal}>bcrypt hashed</span>
            </div>
            <div style={{ height: 1, background: 'var(--border)', margin: '14px 0 12px' }} />
            <button className={styles.btnDanger} onClick={handleLogout}>Logout</button>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
