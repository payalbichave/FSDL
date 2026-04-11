import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import toast from 'react-hot-toast';
import API, { registerUser } from '../lib/api';
import { useAuth } from '../lib/AuthContext';
import styles from '../styles/Auth.module.css';

const DEPARTMENTS = [
  'Computer Engineering',
  'Information Technology',
  'Computer Science and Engineering',
  'Electronics and Telecommunication Engineering',
  'Electrical Engineering',
  'Mechanical Engineering',
];
const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8];

const SLIDES = [
  {
    icon: '\uD83C\uDFEB',
    title: 'Fr. C. Rodrigues Institute of Technology',
    desc: 'Established in 1994, FCRIT is one of the premier engineering colleges in Navi Mumbai, affiliated to the University of Mumbai.',
    stats: [{ val: '1994', label: 'Est.' }, { val: '5', label: 'Branches' }, { val: 'A+', label: 'NAAC' }],
  },
  {
    icon: '\uD83D\uDD10',
    title: 'Smart Institutional Auth',
    desc: 'Use your FCRIT email (rollno@dept.fcrit.ac.in) and we auto-detect your department, semester, and roll number. No manual entry needed!',
    stats: [{ val: 'Auto', label: 'Detect' }, { val: 'FCRIT', label: 'Only' }, { val: 'Secure', label: 'OTP' }],
  },
  {
    icon: '\uD83D\uDCC4',
    title: 'Department-Scoped Notes',
    desc: 'Notes are auto-tagged with your department and semester. A Sem-3 Computer Engineering student only sees relevant content from peers.',
    stats: [{ val: 'Dept', label: 'Scoped' }, { val: 'PDF', label: 'Support' }, { val: 'AI', label: 'Summaries' }],
  },
  {
    icon: '\uD83D\uDE80',
    title: 'Built for Your Success',
    desc: 'AI chatbot, skill paths, study timer, resource library, events — everything you need to excel academically and prepare for placements.',
    stats: [{ val: '10+', label: 'Features' }, { val: 'Free', label: 'Forever' }, { val: 'Local', label: 'AI' }],
  },
];

export default function RegisterPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [form, setForm] = useState({
    name: '', email: '', password: '', confirm: '',
    department: '', semester: '',
  });
  const [loading, setLoading] = useState(false);
  const [activeSlide, setActiveSlide] = useState(0);
  const [emailParsed, setEmailParsed] = useState(null);
  const [step, setStep] = useState(1);

  // Auto-rotate carousel
  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % SLIDES.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  // Live email parsing with debounce
  const parseEmail = useCallback((email) => {
    if (!email || !email.includes('@')) { setEmailParsed(null); return; }
    const t = setTimeout(() => {
      API.post('/auth/parse-email', { email })
        .then(({ data }) => {
          setEmailParsed(data);
          if (data.detected && data.department) {
            setForm((prev) => ({ ...prev, department: data.department }));
          }
        })
        .catch(() => setEmailParsed(null));
    }, 400);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const cleanup = parseEmail(form.email);
    return cleanup;
  }, [form.email, parseEmail]);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleNext = (e) => {
    e.preventDefault();
    if (!form.name) return toast.error('Name is required');
    if (!form.email) return toast.error('Email is required');
    if (!form.password || form.password.length < 6) return toast.error('Password must be at least 6 characters');
    if (form.password !== form.confirm) return toast.error('Passwords do not match');

    // Always go to step 2 for semester selection
    setStep(2);
  };

  const handleSubmitDirect = async () => {
    try {
      setLoading(true);
      const { data } = await registerUser({
        name: form.name, email: form.email, password: form.password,
        department: form.department, semester: parseInt(form.semester) || undefined,
      });
      login(data.token, data);
      toast.success(data.message || 'Account created!');
      router.push(data.isVerified === false ? `/verify-otp?email=${encodeURIComponent(data.email)}` : '/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally { setLoading(false); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.department) return toast.error('Please select your department');
    if (!form.semester) return toast.error('Please select your semester');
    await handleSubmitDirect();
  };

  const autoDetected = emailParsed?.detected && emailParsed?.department;

  return (
    <div className={styles.page}>
      {/* ── Left: Register Form ── */}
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

          <h1 className={styles.title}>Create account</h1>
          <p className={styles.sub}>
            {step === 1
              ? (autoDetected ? 'Use your FCRIT email — we handle the rest' : 'Step 1 of 2 — Personal details')
              : 'Step 2 of 2 — Academic info'}
          </p>

          {/* Step indicator */}
          <div style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
            <div style={{ flex: 1, height: 4, borderRadius: 2, background: 'var(--primary)', transition: 'all 0.3s' }} />
            <div style={{ flex: 1, height: 4, borderRadius: 2, background: (step >= 2 || autoDetected) ? 'var(--primary)' : 'var(--border2)', transition: 'all 0.3s' }} />
          </div>

          {step === 1 ? (
            <form onSubmit={handleNext}>
              <div className={styles.group}>
                <label className={styles.label}>Full Name</label>
                <div className={styles.inputWrap}>
                  <span className={styles.inputIcon}>{'\uD83D\uDC64'}</span>
                  <input className={styles.input} name="name" placeholder="Your full name"
                    value={form.name} onChange={handleChange} required />
                </div>
              </div>

              <div className={styles.group}>
                <label className={styles.label}>FCRIT Email</label>
                <div className={styles.inputWrap}>
                  <span className={styles.inputIcon}>{'\u2709'}</span>
                  <input className={styles.input} type="email" name="email"
                    placeholder="rollno@dept.fcrit.ac.in"
                    value={form.email} onChange={handleChange} required />
                </div>

                {/* Live detection feedback */}
                {emailParsed && (
                  <div style={{
                    marginTop: 8, padding: '8px 12px', borderRadius: 8, fontSize: 12,
                    background: autoDetected ? 'rgba(13,148,136,0.08)' : emailParsed.isFaculty ? 'rgba(124,58,237,0.08)' : 'rgba(220,38,38,0.06)',
                    color: autoDetected ? 'var(--teal)' : emailParsed.isFaculty ? 'var(--purple)' : 'var(--coral)',
                    border: `1px solid ${autoDetected ? 'rgba(13,148,136,0.2)' : emailParsed.isFaculty ? 'rgba(124,58,237,0.2)' : 'rgba(220,38,38,0.15)'}`,
                    transition: 'all 0.3s',
                  }}>
                    {autoDetected ? (
                      <div>
                        <div style={{ fontWeight: 600, marginBottom: 4 }}>Auto-detected from FCRIT email</div>
                        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                          <span>Roll: <strong>{emailParsed.rollNo}</strong></span>
                          <span>Dept: <strong>{emailParsed.deptCode?.toUpperCase()}</strong></span>
                          <span>Sem: <strong>{emailParsed.estimatedSemester}</strong></span>
                          <span>Batch: <strong>{emailParsed.admissionYear}</strong></span>
                        </div>
                      </div>
                    ) : emailParsed.isFaculty ? (
                      <span>Faculty/Staff email detected</span>
                    ) : (
                      <span>{emailParsed.error}</span>
                    )}
                  </div>
                )}
              </div>

              <div className={styles.group}>
                <label className={styles.label}>Password</label>
                <div className={styles.inputWrap}>
                  <span className={styles.inputIcon}>{'\uD83D\uDD12'}</span>
                  <input className={styles.input} type="password" name="password" placeholder="Min. 6 characters"
                    value={form.password} onChange={handleChange} required />
                </div>
              </div>

              <div className={styles.group}>
                <label className={styles.label}>Confirm Password</label>
                <div className={styles.inputWrap}>
                  <span className={styles.inputIcon}>{'\uD83D\uDD12'}</span>
                  <input className={styles.input} type="password" name="confirm" placeholder="Repeat password"
                    value={form.confirm} onChange={handleChange} required />
                </div>
              </div>

              <button className={styles.btn} type="submit" disabled={loading}>
                {loading ? 'Creating account...' : autoDetected ? 'Create Account' : 'Continue'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleSubmit}>
              {autoDetected ? (
                <div style={{
                  padding: '12px 16px', borderRadius: 10, marginBottom: 18,
                  background: 'rgba(13,148,136,0.06)', border: '1px solid rgba(13,148,136,0.15)',
                }}>
                  <div style={{ fontSize: 12, color: 'var(--teal)', fontWeight: 600, marginBottom: 6 }}>
                    Detected from your FCRIT email
                  </div>
                  <div style={{ display: 'flex', gap: 16, fontSize: 13, color: 'var(--text2)' }}>
                    <span>Roll: <strong style={{ color: 'var(--text)' }}>{emailParsed.rollNo}</strong></span>
                    <span>Dept: <strong style={{ color: 'var(--text)' }}>{emailParsed.deptCode?.toUpperCase()}</strong></span>
                    <span>{form.department}</span>
                  </div>
                </div>
              ) : (
                <>
                  <p style={{ fontSize: 13, color: 'var(--text3)', marginBottom: 16 }}>
                    Select your department and semester:
                  </p>
                  <div className={styles.group}>
                    <label className={styles.label}>Department</label>
                    <div className={styles.inputWrap}>
                      <span className={styles.inputIcon}>{'\uD83C\uDFEB'}</span>
                      <select className={styles.input} name="department" value={form.department}
                        onChange={handleChange} required style={{ cursor: 'pointer' }}>
                        <option value="">Select your department</option>
                        {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
                      </select>
                    </div>
                  </div>
                </>
              )}

              <div className={styles.group}>
                <label className={styles.label}>Current Semester</label>
                <div className={styles.inputWrap}>
                  <span className={styles.inputIcon}>{'\uD83D\uDCDA'}</span>
                  <select className={styles.input} name="semester" value={form.semester}
                    onChange={handleChange} required style={{ cursor: 'pointer' }}>
                    <option value="">Select your current semester</option>
                    {SEMESTERS.map((s) => <option key={s} value={s}>Semester {s}</option>)}
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 10, marginTop: 6 }}>
                <button type="button" onClick={() => setStep(1)}
                  style={{
                    flex: '0 0 auto', padding: '13px 20px', borderRadius: 10,
                    border: '1.5px solid var(--border2)', background: 'transparent',
                    color: 'var(--text2)', fontSize: 14, fontWeight: 500, cursor: 'pointer', fontFamily: 'inherit',
                  }}>
                  Back
                </button>
                <button className={styles.btn} type="submit" disabled={loading} style={{ flex: 1 }}>
                  {loading ? 'Creating account...' : 'Create Account'}
                </button>
              </div>
            </form>
          )}

          <div className={styles.divider}>or</div>
          <p className={styles.foot}>
            Already have an account?{' '}
            <Link href="/login" className={styles.link}>Sign in</Link>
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
