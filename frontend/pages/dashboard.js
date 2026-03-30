import { useEffect, useRef } from 'react';
import AppLayout from '../components/layout/AppLayout';
import StatCard from '../components/ui/StatCard';
import { fetchDashboard } from '../lib/api';

export async function getServerSideProps(ctx) {
  // Token forwarded from cookie in production; here we return empty fallback for SSR
  return { props: { fallback: true } };
}

export default function DashboardPage() {
  const activityRef = useRef(null);
  const donutRef    = useRef(null);
  const actChart    = useRef(null);
  const donutChart  = useRef(null);

  useEffect(() => {
    let data = { stats: { totalNotes: 47, completedTasks: 24, pendingTasks: 7 }, subjectBreakdown: [] };

    // Try real API; fall back to demo data
    fetchDashboard()
      .then((res) => { data = res.data; })
      .catch(() => {})
      .finally(() => drawCharts(data));

    function drawCharts() {
      if (typeof window === 'undefined') return;
      import('chart.js').then(({ Chart, registerables }) => {
        Chart.register(...registerables);

        if (actChart.current) actChart.current.destroy();
        actChart.current = new Chart(activityRef.current, {
          type: 'bar',
          data: {
            labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
            datasets: [
              { label: 'Study hrs', data: [5, 8, 6, 9, 7, 11, 4], backgroundColor: 'rgba(79,142,247,0.55)', borderRadius: 5, borderSkipped: false },
              { label: 'Tasks',     data: [2, 4, 3, 5, 4, 6,  1], backgroundColor: 'rgba(0,201,167,0.45)',  borderRadius: 5, borderSkipped: false },
            ],
          },
          options: {
            responsive: true, maintainAspectRatio: false,
            plugins: { legend: { display: false }, tooltip: { backgroundColor: '#0F1E35', titleColor: '#97AECB', bodyColor: '#E8F0FE', borderColor: 'rgba(79,142,247,0.2)', borderWidth: 1 } },
            scales: {
              x: { grid: { color: 'rgba(79,142,247,0.06)' }, ticks: { color: '#5C789F', font: { size: 11 } } },
              y: { grid: { color: 'rgba(79,142,247,0.06)' }, ticks: { color: '#5C789F', font: { size: 11 } } },
            },
          },
        });

        if (donutChart.current) donutChart.current.destroy();
        donutChart.current = new Chart(donutRef.current, {
          type: 'doughnut',
          data: {
            labels: ['CS', 'Maths', 'Physics', 'English', 'Stats'],
            datasets: [{ data: [38, 22, 18, 12, 10], backgroundColor: ['rgba(79,142,247,0.8)', 'rgba(155,107,255,0.8)', 'rgba(0,201,167,0.8)', 'rgba(255,107,107,0.7)', 'rgba(255,184,76,0.8)'], borderWidth: 0, hoverOffset: 4 }],
          },
          options: {
            responsive: true, maintainAspectRatio: false, cutout: '72%',
            plugins: { legend: { display: true, position: 'right', labels: { color: '#97AECB', font: { size: 11 }, boxWidth: 10, padding: 8 } }, tooltip: { backgroundColor: '#0F1E35', titleColor: '#97AECB', bodyColor: '#E8F0FE' } },
          },
        });
      });
    }

    return () => {
      actChart.current?.destroy();
      donutChart.current?.destroy();
    };
  }, []);

  const activity = [
    { color: '#4F8EF7', text: 'Uploaded OS Chapter 5.pdf',          time: '2h ago' },
    { color: '#00C9A7', text: 'Completed DSA Assignment 3',          time: '4h ago' },
    { color: '#9B6BFF', text: 'Joined group ML Study Crew',          time: 'Yesterday' },
    { color: '#FFB84C', text: 'Shared Linear Algebra notes',         time: 'Yesterday' },
  ];

  return (
    <AppLayout>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontFamily: "'DM Serif Display', serif", fontSize: 26, color: 'var(--text)' }}>Good morning, Student 👋</h1>
        <p style={{ fontSize: 13, color: 'var(--text3)', marginTop: 5 }}>
          {new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
        </p>
      </div>

      {/* Stat Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14, marginBottom: 24 }}>
        <StatCard label="Total Notes"    value="47" delta="↑ 3 this week" deltaType="up"   icon="📄" color="blue"  />
        <StatCard label="Tasks Done"     value="24" delta="↑ 5 today"     deltaType="up"   icon="✓"  color="teal"  />
        <StatCard label="Pending Tasks"  value="7"  delta="2 overdue"     deltaType="down" icon="⏱" color="coral" />
        <StatCard label="Study Hours"    value="63" delta="↑ 12h vs last week" deltaType="up" icon="◷" color="amber" />
      </div>

      {/* Charts + Activity */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: 18 }}>
        <div style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 14, padding: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
            <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--text)' }}>Weekly Study Activity</span>
            <div style={{ display: 'flex', gap: 12 }}>
              {[['var(--accent)', 'Study hrs'], ['var(--teal)', 'Tasks']].map(([c, l]) => (
                <div key={l} style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, color: 'var(--text3)' }}>
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: c, display: 'inline-block' }} />{l}
                </div>
              ))}
            </div>
          </div>
          <div style={{ position: 'relative', height: 190, marginTop: 14 }}>
            <canvas ref={activityRef} />
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 14, padding: 20 }}>
            <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text)', marginBottom: 12 }}>Recent Activity</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {activity.map((a, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '9px 12px', background: 'var(--card2)', borderRadius: 8 }}>
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: a.color, flexShrink: 0 }} />
                  <div style={{ flex: 1, fontSize: 12.5, color: 'var(--text2)' }}>{a.text}</div>
                  <div style={{ fontSize: 11, color: 'var(--text3)' }}>{a.time}</div>
                </div>
              ))}
            </div>
          </div>

          <div style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 14, padding: 20, flex: 1 }}>
            <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text)', marginBottom: 10 }}>Subject Breakdown</div>
            <div style={{ height: 130, position: 'relative' }}>
              <canvas ref={donutRef} />
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
