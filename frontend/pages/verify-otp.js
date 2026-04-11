import { useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import toast from 'react-hot-toast';
import API from '../lib/api';
import { useAuth } from '../lib/AuthContext';
import styles from '../styles/Auth.module.css';

export default function VerifyOTPPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const email = router.query.email || user?.email || '';

  const handleVerify = async (e) => {
    e.preventDefault();
    if (otp.length !== 6) return toast.error('Enter 6-digit OTP');
    try {
      setLoading(true);
      await API.post('/auth/verify-otp', { email, otp });
      toast.success('Email verified!');
      router.push('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Verification failed');
    } finally { setLoading(false); }
  };

  const handleResend = async () => {
    try {
      await API.post('/auth/resend-otp', { email });
      toast.success('OTP resent to your email');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Resend failed');
    }
  };

  return (
    <div className={styles.wrap}>
      <div className={styles.card}>
        <div className={styles.logoIcon}><img src="/fcrit-logo.png" alt="FCRIT" /></div>
        <h1 className={styles.title}>Verify Email</h1>
        <p className={styles.sub}>Enter the 6-digit code sent to {email || 'your email'}</p>

        <form onSubmit={handleVerify}>
          <div className={styles.group}>
            <label className={styles.label}>Verification Code</label>
            <input className={styles.input} placeholder="000000" value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
              style={{ textAlign: 'center', fontSize: 24, letterSpacing: 8, fontWeight: 600 }} />
          </div>
          <button className={styles.btn} type="submit" disabled={loading}>
            {loading ? 'Verifying...' : 'Verify'}
          </button>
        </form>

        <div className={styles.divider}>or</div>
        <p className={styles.foot}>
          Didn't receive it?{' '}
          <button onClick={handleResend} className={styles.link} style={{ background: 'none', border: 'none', cursor: 'pointer', font: 'inherit' }}>Resend OTP</button>
        </p>
        <p className={styles.foot} style={{ marginTop: 8 }}>
          <Link href="/dashboard" className={styles.link}>Skip for now</Link>
        </p>
      </div>
    </div>
  );
}
