import Link from 'next/link';
import { useRouter } from 'next/router';
import { useAuth } from '../../lib/AuthContext';
import styles from './Sidebar.module.css';

const NAV = [
  { href: '/dashboard',      icon: '⊞', label: 'Dashboard' },
  { href: '/notes',          icon: '📄', label: 'Notes' },
  { href: '/tasks',          icon: '✓',  label: 'Tasks' },
  { href: '/collaboration',  icon: '⚬',  label: 'Collaboration' },
  { href: '/profile',        icon: '○',  label: 'Profile' },
];

export default function Sidebar() {
  const { pathname } = useRouter();
  const { user, logout } = useAuth();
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
          <div className={styles.logoIcon}>CC</div>
          <div>
            <div className={styles.logoText}>Campus Connect</div>
            <div className={styles.logoSub}>Academic Portal</div>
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
        <button className={styles.logoutBtn} onClick={handleLogout}>
          <span className={styles.navIcon}>↩</span> Logout
        </button>
      </nav>

      <div className={styles.footer}>
        <Link href="/profile" className={styles.userPill}>
          <div className={styles.avatar}>{initials}</div>
          <div>
            <div className={styles.userName}>{user?.name || 'Student'}</div>
            <div className={styles.userRole}>{user?.programme || 'Campus Connect'}</div>
          </div>
        </Link>
      </div>
    </aside>
  );
}
