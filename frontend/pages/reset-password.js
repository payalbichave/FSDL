import { useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import toast from 'react-hot-toast';
import API from '../lib/api';
import styles from '../styles/Auth.module.css';

export default function ResetPasswordPage() {
  const router = useRouter();
  const { token } = router.query;
  const [form, setForm] = useState({ password: '', confirm: '' });
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.password || form.password.length < 6) return toast.error('Password must be at least 6 characters');
    if (form.password !== form.confirm) return toast.error('Passwords do not match');
    if (!token) return toast.error('Invalid reset link');
    try {
      setLoading(true);
      await API.post('/auth/reset-password', { token, password: form.password });
      setDone(true);
      toast.success('Password reset successful!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Reset failed');
    } finally { setLoading(false); }
  };

  return (
    <div className={styles.wrap}>
      <div className={styles.card}>
        <div className={styles.logoIcon}><img src="/fcrit-logo.png" alt="FCRIT" /></div>
        <h1 className={styles.title}>New Password</h1>
        <p className={styles.sub}>Enter your new password</p>

        {done ? (
          <div style={{ textAlign: 'center', padding: '20px 0' }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>{'\u2713'}</div>
            <p style={{ color: 'var(--teal)', fontSize: 14, fontWeight: 500 }}>Password reset successful!</p>
            <Link href="/login" className={styles.btn} style={{ display: 'block', marginTop: 16, textAlign: 'center', textDecoration: 'none' }}>Go to Login</Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className={styles.group}>
              <label className={styles.label}>New Password</label>
              <input className={styles.input} type="password" placeholder="Min. 6 characters" value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })} />
            </div>
            <div className={styles.group}>
              <label className={styles.label}>Confirm Password</label>
              <input className={styles.input} type="password" placeholder="Repeat password" value={form.confirm}
                onChange={(e) => setForm({ ...form, confirm: e.target.value })} />
            </div>
            <button className={styles.btn} type="submit" disabled={loading}>
              {loading ? 'Resetting...' : 'Reset Password'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
