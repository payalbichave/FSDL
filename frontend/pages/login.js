import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { loginUser } from '../lib/api';
import { useAuth } from '../lib/AuthContext';
import styles from '../styles/Auth.module.css';

const SLIDES = [
  {
    icon: '\uD83C\uDF93',
    title: 'Welcome to Campus Connect',
    desc: 'The all-in-one academic platform for FCRIT students. Collaborate, learn, and grow together with your peers across all departments.',
    stats: [
      { val: '5', label: 'Departments' },
      { val: '24K+', label: 'Library Books' },
      { val: '8', label: 'Semesters' },
    ],
  },
  {
    icon: '\uD83E\uDD16',
    title: 'AI-Powered Learning',
    desc: 'Get instant doubt resolution with our local AI assistant powered by Ollama. Summarize notes, generate quizzes, and learn smarter — all with zero API costs.',
    stats: [
      { val: '0', label: 'API Cost' },
      { val: '12+', label: 'tok/sec' },
      { val: '\u221E', label: 'No Limits' },
    ],
  },
  {
    icon: '\uD83D\uDCDA',
    title: 'FCRIT Library Integration',
    desc: 'Access 24,000+ books from the FCRIT library catalog. Browse IEEE, Springer, ASME, and Pearson e-resources. Find shelf locations and check availability.',
    stats: [
      { val: '24K+', label: 'Resources' },
      { val: '4', label: 'E-Databases' },
      { val: '5\u2605', label: 'Rated' },
    ],
  },
  {
    icon: '\u23F1\uFE0F',
    title: 'Track Your Progress',
    desc: 'Pomodoro study timer, skill development paths, XP rewards, streak tracking, and detailed analytics to keep you accountable and motivated.',
    stats: [
      { val: '6', label: 'Skill Paths' },
      { val: '25', label: 'XP/Milestone' },
      { val: '30d', label: 'Analytics' },
    ],
  },
  {
    icon: '\uD83D\uDCC5',
    title: 'Events & Collaboration',
    desc: 'Create study groups, schedule sessions, join campus events, and collaborate with peers from your department. Real-time chat powered by Socket.io.',
    stats: [
      { val: 'Live', label: 'Real-time' },
      { val: 'Dept', label: 'Scoped' },
      { val: 'RSVP', label: 'System' },
    ],
  },
];

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [activeSlide, setActiveSlide] = useState(0);

  // Auto-rotate carousel
  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % SLIDES.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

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
    <div className={styles.page}>
      {/* ── Left: Login Form ── */}
      <div className={styles.formPanel}>
        <div className={styles.formInner}>
          <div className={styles.logoRow}>
            <div className={styles.logoIcon}>
              <img src="/fcrit-logo.png" alt="FCRIT" />
            </div>
            <div className={styles.logoLabel}>
              <div className={styles.logoTitle}>Campus Connect</div>
              <div className={styles.logoSub}>FCRIT Academic Portal</div>
            </div>
          </div>

          <h1 className={styles.title}>Welcome back</h1>
          <p className={styles.sub}>Sign in to continue to your dashboard</p>

          <form onSubmit={handleSubmit}>
            <div className={styles.group}>
              <label className={styles.label}>Email Address</label>
              <div className={styles.inputWrap}>
                <span className={styles.inputIcon}>{'\u2709'}</span>
                <input
                  className={styles.input}
                  type="email"
                  name="email"
                  placeholder="you@fcrit.ac.in"
                  value={form.email}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>
            <div className={styles.group}>
              <label className={styles.label}>Password</label>
              <div className={styles.inputWrap}>
                <span className={styles.inputIcon}>{'\uD83D\uDD12'}</span>
                <input
                  className={styles.input}
                  type="password"
                  name="password"
                  placeholder="Enter your password"
                  value={form.password}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className={styles.forgotRow}>
              <Link href="/forgot-password" className={styles.forgotLink}>Forgot password?</Link>
            </div>

            <button className={styles.btn} type="submit" disabled={loading}>
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className={styles.divider}>or</div>
          <p className={styles.foot}>
            Don&apos;t have an account?{' '}
            <Link href="/register" className={styles.link}>Register here</Link>
          </p>
        </div>
      </div>

      {/* ── Right: Carousel ── */}
      <div className={styles.carouselPanel}>
        <div className={styles.bgShapes}>
          <div className={`${styles.shape} ${styles.shape1}`} />
          <div className={`${styles.shape} ${styles.shape2}`} />
          <div className={`${styles.shape} ${styles.shape3}`} />
          <div className={`${styles.shape} ${styles.shape4}`} />
        </div>

        <div className={styles.carouselContent}>
          <div className={styles.slideContainer}>
            {SLIDES.map((slide, i) => (
              <div key={i} className={`${styles.slide} ${activeSlide === i ? styles.slideActive : ''}`}>
                <div className={styles.slideIcon}>{slide.icon}</div>
                <div className={styles.slideTitle}>{slide.title}</div>
                <div className={styles.slideDesc}>{slide.desc}</div>
                {slide.stats && (
                  <div className={styles.slideStats}>
                    {slide.stats.map((s, j) => (
                      <div key={j} className={styles.slideStat}>
                        <div className={styles.slideStatVal}>{s.val}</div>
                        <div className={styles.slideStatLabel}>{s.label}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className={styles.dots}>
            {SLIDES.map((_, i) => (
              <button key={i}
                className={`${styles.dot} ${activeSlide === i ? styles.dotActive : ''}`}
                onClick={() => setActiveSlide(i)} />
            ))}
          </div>
        </div>

        <div className={styles.carouselFooter}>
          <div className={styles.carouselFooterText}>
            Fr. C. Rodrigues Institute of Technology, Vashi, Navi Mumbai
          </div>
        </div>
      </div>
    </div>
  );
}
