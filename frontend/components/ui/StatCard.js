import styles from './StatCard.module.css';

export default function StatCard({ label, value, delta, deltaType = 'up', icon, color = 'blue' }) {
  return (
    <div className={`${styles.card} ${styles[color]}`}>
      <div className={styles.label}>{label}</div>
      <div className={styles.value}>{value}</div>
      {delta && (
        <div className={`${styles.delta} ${styles[deltaType]}`}>{delta}</div>
      )}
      {icon && <div className={styles.icon}>{icon}</div>}
    </div>
  );
}
