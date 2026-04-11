import Link from 'next/link';
import { useRouter } from 'next/router';
import { useAuth } from '../../lib/AuthContext';
import { useTheme } from '../../lib/ThemeContext';
import styles from './Sidebar.module.css';

const NAV = [
  { href: '/dashboard',      icon: '\u229E', label: 'Dashboard' },
  { href: '/notes',          icon: '\uD83D\uDCC4', label: 'Notes' },
  { href: '/tasks',          icon: '\u2713',  label: 'Tasks' },
  { href: '/ai-chat',        icon: '\uD83E\uDD16', label: 'AI Assistant' },
  { href: '/library',        icon: '\uD83D\uDCDA', label: 'Library' },
  { href: '/skills',         icon: '\uD83C\uDFAF', label: 'Skills' },
  { href: '/study-timer',    icon: '\u23F1',  label: 'Study Timer' },
  { href: '/events',         icon: '\uD83D\uDCC5', label: 'Events' },
  { href: '/collaboration',  icon: '\u26AC',  label: 'Collaboration' },
  { href: '/profile',        icon: '\u25CB',  label: 'Profile' },
];

export default function Sidebar() {
  const { pathname } = useRouter();
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const router = useRouter();

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  const initials = user?.name
    ? user.name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
    : 'CC';

  return (
    <aside className={styles.sidebar}>
      <div className={styles.logo}>
        <div className={styles.logoMark}>
          <img src="/fcrit-logo.png" alt="FCRIT" className={styles.logoImg} />
          <div>
            <div className={styles.logoText}>Campus Connect</div>
            <div className={styles.logoSub}>FCRIT Academic Portal</div>
          </div>
        </div>
      </div>

      <nav className={styles.nav}>
        {NAV.map(({ href, icon, label }) => (
          <Link key={href} href={href} className={`${styles.navItem} ${pathname === href ? styles.active : ''}`}>
            <span className={styles.navIcon}>{icon}</span>
            {label}
          </Link>
        ))}

        <div className={styles.spacer} />

        <button className={styles.themeBtn} onClick={toggleTheme}>
          <span className={styles.navIcon}>{theme === 'light' ? '\uD83C\uDF19' : '\u2600\uFE0F'}</span>
          {theme === 'light' ? 'Dark Mode' : 'Light Mode'}
        </button>

        <button className={styles.logoutBtn} onClick={handleLogout}>
          <span className={styles.navIcon}>{'\u21A9'}</span> Logout
        </button>
      </nav>

      <div className={styles.footer}>
        <Link href="/profile" className={styles.userPill}>
          <div className={styles.avatar}>{initials}</div>
          <div>
            <div className={styles.userName}>{user?.name || 'Student'}</div>
            <div className={styles.userRole}>
              {user?.department
                ? `${user.department.split(' ').map(w => w[0]).join('')} - Sem ${user.semester}`
                : 'FCRIT Student'}
            </div>
          </div>
        </Link>
      </div>
    </aside>
  );
}
