import { useState, useEffect, useRef } from 'react';
import AppLayout from '../components/layout/AppLayout';
import StatCard from '../components/ui/StatCard';
import { fetchDashboard } from '../lib/api';
import { useAuth } from '../lib/AuthContext';

export default function DashboardPage() {
  const { user } = useAuth();
  const activityRef = useRef(null);
  const donutRef = useRef(null);
  const actChart = useRef(null);
  const donutChart = useRef(null);

  const [stats, setStats] = useState({ totalNotes: 0, completedTasks: 0, pendingTasks: 0 });
  const [activity, setActivity] = useState([]);
  const [subjectData, setSubjectData] = useState({ labels: [], data: [] });
  const [weeklyData, setWeeklyData] = useState({ labels: [], notes: [], tasks: [] });

  useEffect(() => {
    fetchDashboard()
      .then((res) => {
        const d = res.data;
        setStats(d.stats);

        // Build activity feed from recent notes + tasks
        const items = [];
        (d.recentNotes || []).forEach((n) => {
          items.push({ color: '#4F8EF7', text: `Uploaded ${n.title}`, time: timeAgo(n.createdAt) });
        });
        (d.recentTasks || []).forEach((t) => {
          const action = t.status === 'completed' ? 'Completed' : 'Added';
          items.push({ color: '#00C9A7', text: `${action} ${t.title}`, time: timeAgo(t.updatedAt) });
        });
        items.sort((a, b) => 0); // keep server order
        setActivity(items.slice(0, 5));

        // Subject breakdown
        const sb = d.subjectBreakdown || [];
        setSubjectData({
          labels: sb.map((s) => s._id || 'Other'),
          data: sb.map((s) => s.count),
        });

        // Weekly activity
        const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        const wt = d.weeklyTasks || [];
        const wn = d.weeklyNotesData || [];
        setWeeklyData({
          labels: days,
          notes: days.map((day) => { const f = wn.find((w) => w.day === day); return f ? f.notes : 0; }),
          tasks: days.map((day) => { const f = wt.find((w) => w.day === day); return f ? f.tasks : 0; }),
        });
      })
      .catch(() => {});
  }, []);

  // Draw charts when data changes
  useEffect(() => {
    if (typeof window === 'undefined') return;
    import('chart.js').then(({ Chart, registerables }) => {
      Chart.register(...registerables);

      if (actChart.current) actChart.current.destroy();
      actChart.current = new Chart(activityRef.current, {
        type: 'bar',
        data: {
          labels: weeklyData.labels,
          datasets: [
            { label: 'Notes', data: weeklyData.notes, backgroundColor: 'rgba(167,49,33,0.6)', borderRadius: 5, borderSkipped: false },
            { label: 'Tasks', data: weeklyData.tasks, backgroundColor: 'rgba(13,148,136,0.5)', borderRadius: 5, borderSkipped: false },
          ],
        },
        options: {
          responsive: true, maintainAspectRatio: false,
          plugins: { legend: { display: false }, tooltip: { backgroundColor: 'var(--card)', titleColor: 'var(--text2)', bodyColor: 'var(--text)', borderColor: 'var(--border)', borderWidth: 1 } },
          scales: {
            x: { grid: { color: 'rgba(0,0,0,0.04)' }, ticks: { color: 'var(--text3)', font: { size: 11 } } },
            y: { grid: { color: 'rgba(0,0,0,0.04)' }, ticks: { color: 'var(--text3)', font: { size: 11 } } },
          },
        },
      });

      if (donutChart.current) donutChart.current.destroy();
      if (subjectData.labels.length > 0) {
        donutChart.current = new Chart(donutRef.current, {
          type: 'doughnut',
          data: {
            labels: subjectData.labels,
            datasets: [{ data: subjectData.data, backgroundColor: ['rgba(167,49,33,0.8)', 'rgba(124,58,237,0.8)', 'rgba(13,148,136,0.8)', 'rgba(220,38,38,0.7)', 'rgba(217,119,6,0.8)', 'rgba(22,163,74,0.8)'], borderWidth: 0, hoverOffset: 4 }],
          },
          options: {
            responsive: true, maintainAspectRatio: false, cutout: '72%',
            plugins: { legend: { display: true, position: 'right', labels: { color: 'var(--text2)', font: { size: 11 }, boxWidth: 10, padding: 8 } }, tooltip: { backgroundColor: 'var(--card)', titleColor: 'var(--text2)', bodyColor: 'var(--text)' } },
          },
        });
      }
    });

    return () => {
      actChart.current?.destroy();
      donutChart.current?.destroy();
    };
  }, [weeklyData, subjectData]);

  const firstName = user?.name ? user.name.split(' ')[0] : 'Student';
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <AppLayout>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: 26, color: 'var(--text)' }}>{greeting}, {firstName}</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 5 }}>
          <span style={{ fontSize: 13, color: 'var(--text3)' }}>
            {new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </span>
          {user?.department && (
            <>
              <span style={{ color: 'var(--border)' }}>|</span>
              <span style={{ fontSize: 11, padding: '2px 9px', background: 'rgba(167,49,33,0.12)', color: 'var(--primary)', borderRadius: 10 }}>
                {user.department}
              </span>
              <span style={{ fontSize: 11, padding: '2px 9px', background: 'rgba(0,201,167,0.12)', color: 'var(--teal)', borderRadius: 10 }}>
                Sem {user.semester}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Stat Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14, marginBottom: 24 }}>
        <StatCard label="Total Notes" value={String(stats.totalNotes)} delta="" deltaType="up" icon="📄" color="blue" />
        <StatCard label="Tasks Done" value={String(stats.completedTasks)} delta="" deltaType="up" icon="✓" color="teal" />
        <StatCard label="Pending Tasks" value={String(stats.pendingTasks)} delta="" deltaType="down" icon="⏱" color="coral" />
        <StatCard label="Total Tasks" value={String(stats.completedTasks + stats.pendingTasks)} delta="" deltaType="up" icon="◷" color="amber" />
      </div>

      {/* Charts + Activity */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: 18 }}>
        <div style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 14, padding: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
            <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--text)' }}>Weekly Activity</span>
            <div style={{ display: 'flex', gap: 12 }}>
              {[['var(--primary)', 'Notes'], ['var(--teal)', 'Tasks']].map(([c, l]) => (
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
              {activity.length > 0 ? activity.map((a, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '9px 12px', background: 'var(--card2)', borderRadius: 8 }}>
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: a.color, flexShrink: 0 }} />
                  <div style={{ flex: 1, fontSize: 12.5, color: 'var(--text2)' }}>{a.text}</div>
                  <div style={{ fontSize: 11, color: 'var(--text3)' }}>{a.time}</div>
                </div>
              )) : (
                <div style={{ textAlign: 'center', padding: 20, color: 'var(--text3)', fontSize: 12 }}>No recent activity. Start by uploading notes or adding tasks!</div>
              )}
            </div>
          </div>

          <div style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 14, padding: 20, flex: 1 }}>
            <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text)', marginBottom: 10 }}>Subject Breakdown</div>
            <div style={{ height: 130, position: 'relative' }}>
              {subjectData.labels.length > 0 ? (
                <canvas ref={donutRef} />
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text3)', fontSize: 12 }}>Upload notes to see subject breakdown</div>
              )}
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days === 1) return 'Yesterday';
  return `${days}d ago`;
}
