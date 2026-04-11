import { useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import API from '../lib/api';
import styles from '../styles/Auth.module.css';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email) return toast.error('Enter your email');
    try {
      setLoading(true);
      await API.post('/auth/forgot-password', { email });
      setSent(true);
      toast.success('Reset link sent to your email');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send reset email');
    } finally { setLoading(false); }
  };

  return (
    <div className={styles.wrap}>
      <div className={styles.card}>
        <div className={styles.logoIcon}><img src="/fcrit-logo.png" alt="FCRIT" /></div>
        <h1 className={styles.title}>Reset Password</h1>
        <p className={styles.sub}>Enter your email to receive a reset link</p>

        {sent ? (
          <div style={{ textAlign: 'center', padding: '20px 0' }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>{'\u2709'}</div>
            <p style={{ color: 'var(--text2)', fontSize: 14 }}>Check your email for the reset link.</p>
            <p style={{ color: 'var(--text3)', fontSize: 12, marginTop: 8 }}>If you don't see it, check your spam folder.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className={styles.group}>
              <label className={styles.label}>Email Address</label>
              <input className={styles.input} type="email" placeholder="you@fcrit.ac.in" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <button className={styles.btn} type="submit" disabled={loading}>
              {loading ? 'Sending...' : 'Send Reset Link'}
            </button>
          </form>
        )}

        <div className={styles.divider}>or</div>
        <p className={styles.foot}>
          Remember your password?{' '}
          <Link href="/login" className={styles.link}>Sign in</Link>
        </p>
      </div>
    </div>
  );
}
