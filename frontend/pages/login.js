import { useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { loginUser } from '../lib/api';
import { useAuth } from '../lib/AuthContext';
import styles from '../styles/Auth.module.css';

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [form, setForm]       = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.email || !form.password) return toast.error('All fields are required');
    try {
      setLoading(true);
      const { data } = await loginUser(form);
      login(data.token, data);
      toast.success(`Welcome back, ${data.name}!`);
      router.push('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.wrap}>
      <div className={styles.card}>
        <div className={styles.logoIcon}>CC</div>
        <h1 className={styles.title}>Welcome back</h1>
        <p className={styles.sub}>Sign in to Campus Connect</p>

        <form onSubmit={handleSubmit}>
          <div className={styles.group}>
            <label className={styles.label}>Email Address</label>
            <input
              className={styles.input}
              type="email"
              name="email"
              placeholder="you@university.edu"
              value={form.email}
              onChange={handleChange}
              required
            />
          </div>
          <div className={styles.group}>
            <label className={styles.label}>Password</label>
            <input
              className={styles.input}
              type="password"
              name="password"
              placeholder="••••••••"
              value={form.password}
              onChange={handleChange}
              required
            />
          </div>
          <button className={styles.btn} type="submit" disabled={loading}>
            {loading ? 'Signing in…' : 'Sign In'}
          </button>
        </form>

        <div className={styles.divider}>or</div>
        <p className={styles.foot}>
          Don&apos;t have an account?{' '}
          <Link href="/register" className={styles.link}>Register here</Link>
        </p>
      </div>
    </div>
  );
}
