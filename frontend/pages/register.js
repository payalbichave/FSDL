import { useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { registerUser } from '../lib/api';
import { useAuth } from '../lib/AuthContext';
import styles from '../styles/Auth.module.css';

export default function RegisterPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [form, setForm]       = useState({ name: '', email: '', password: '', confirm: '' });
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.password)
      return toast.error('All fields are required');
    if (form.password !== form.confirm)
      return toast.error('Passwords do not match');
    if (form.password.length < 6)
      return toast.error('Password must be at least 6 characters');
    try {
      setLoading(true);
      const { data } = await registerUser({ name: form.name, email: form.email, password: form.password });
      login(data.token, data);
      toast.success('Account created! Welcome to Campus Connect 🎉');
      router.push('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.wrap}>
      <div className={styles.card}>
        <div className={styles.logoIcon}>CC</div>
        <h1 className={styles.title}>Create account</h1>
        <p className={styles.sub}>Join Campus Connect today</p>

        <form onSubmit={handleSubmit}>
          <div className={styles.group}>
            <label className={styles.label}>Full Name</label>
            <input className={styles.input} name="name" placeholder="Aryan Kumar" value={form.name} onChange={handleChange} required />
          </div>
          <div className={styles.group}>
            <label className={styles.label}>Email Address</label>
            <input className={styles.input} type="email" name="email" placeholder="you@university.edu" value={form.email} onChange={handleChange} required />
          </div>
          <div className={styles.group}>
            <label className={styles.label}>Password</label>
            <input className={styles.input} type="password" name="password" placeholder="Min. 6 characters" value={form.password} onChange={handleChange} required />
          </div>
          <div className={styles.group}>
            <label className={styles.label}>Confirm Password</label>
            <input className={styles.input} type="password" name="confirm" placeholder="Repeat password" value={form.confirm} onChange={handleChange} required />
          </div>
          <button className={styles.btn} type="submit" disabled={loading}>
            {loading ? 'Creating account…' : 'Create Account'}
          </button>
        </form>

        <div className={styles.divider}>or</div>
        <p className={styles.foot}>
          Already have an account?{' '}
          <Link href="/login" className={styles.link}>Sign in</Link>
        </p>
      </div>
    </div>
  );
}
