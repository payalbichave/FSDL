const shimmer = {
  position: 'relative',
  overflow: 'hidden',
  background: 'var(--card2)',
  borderRadius: 8,
};

const pulse = `
@keyframes skeleton-pulse {
  0% { opacity: 0.6; }
  50% { opacity: 0.3; }
  100% { opacity: 0.6; }
}
`;

export function SkeletonLine({ width = '100%', height = 14, style = {} }) {
  return (
    <>
      <style>{pulse}</style>
      <div style={{ ...shimmer, width, height, animation: 'skeleton-pulse 1.5s ease-in-out infinite', ...style }} />
    </>
  );
}

export function SkeletonCard({ height = 160 }) {
  return (
    <>
      <style>{pulse}</style>
      <div style={{
        background: 'var(--card)',
        border: '1px solid var(--border2)',
        borderRadius: 12,
        padding: 18,
        animation: 'skeleton-pulse 1.5s ease-in-out infinite',
      }}>
        <div style={{ ...shimmer, width: 60, height: 20, marginBottom: 12, borderRadius: 20 }} />
        <div style={{ ...shimmer, width: '70%', height: 16, marginBottom: 8 }} />
        <div style={{ ...shimmer, width: '100%', height: 12, marginBottom: 6 }} />
        <div style={{ ...shimmer, width: '85%', height: 12, marginBottom: 16 }} />
        <div style={{ display: 'flex', gap: 8 }}>
          <div style={{ ...shimmer, width: 50, height: 10 }} />
          <div style={{ ...shimmer, width: 40, height: 10 }} />
          <div style={{ ...shimmer, width: 60, height: 10 }} />
        </div>
      </div>
    </>
  );
}

export function SkeletonGrid({ count = 6, columns = 3 }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(${columns}, 1fr)`, gap: 14 }}>
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonCard key={i} />
      ))}
    </div>
  );
}

export function SkeletonStat() {
  return (
    <>
      <style>{pulse}</style>
      <div style={{
        background: 'var(--card)',
        border: '1px solid var(--border2)',
        borderRadius: 12,
        padding: 18,
        animation: 'skeleton-pulse 1.5s ease-in-out infinite',
      }}>
        <div style={{ ...shimmer, width: 80, height: 10, marginBottom: 10 }} />
        <div style={{ ...shimmer, width: 50, height: 28 }} />
      </div>
    </>
  );
}
