import { useState, useEffect } from 'react';
import AppLayout from '../components/layout/AppLayout';
import { fetchEvents, createEvent, rsvpEvent, deleteEvent } from '../lib/api';
import { useAuth } from '../lib/AuthContext';
import toast from 'react-hot-toast';
import styles from '../styles/Events.module.css';

const TYPES = ['study-session', 'workshop', 'meetup', 'exam-prep', 'other'];
const TYPE_ICONS = { 'study-session': '\u{1F4D6}', workshop: '\u{1F6E0}', meetup: '\u{1F91D}', 'exam-prep': '\u{1F4DD}', other: '\u{1F4CC}' };
const TYPE_COLORS = { 'study-session': 'var(--primary)', workshop: 'var(--purple)', meetup: 'var(--teal)', 'exam-prep': 'var(--coral)', other: 'var(--amber)' };

export default function EventsPage() {
  const { user } = useAuth();
  const [events, setEvents] = useState([]);
  const [filterType, setFilterType] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({
    title: '', description: '', type: 'study-session', subject: '',
    date: '', startTime: '', endTime: '', location: '', isOnline: false, meetLink: '', maxAttendees: 0,
  });
  const [loading, setLoading] = useState(false);

  const load = () => {
    const params = { upcoming: 'true' };
    if (filterType) params.type = filterType;
    fetchEvents(params).then((r) => setEvents(r.data)).catch(() => {});
  };

  useEffect(() => { load(); }, [filterType]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.title || !form.date || !form.startTime) return toast.error('Title, date and start time are required');
    setLoading(true);
    try {
      await createEvent({ ...form, maxAttendees: parseInt(form.maxAttendees) || 0 });
      toast.success('Event created!');
      setForm({ title: '', description: '', type: 'study-session', subject: '', date: '', startTime: '', endTime: '', location: '', isOnline: false, meetLink: '', maxAttendees: 0 });
      setShowCreate(false);
      load();
    } catch (err) { toast.error('Failed to create event'); }
    finally { setLoading(false); }
  };

  const handleRSVP = async (id) => {
    try {
      const { data } = await rsvpEvent(id);
      toast.success(data.action === 'joined' ? 'Joined event!' : 'Left event');
      load();
    } catch (err) { toast.error(err.response?.data?.message || 'RSVP failed'); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this event?')) return;
    try {
      await deleteEvent(id);
      toast.success('Event deleted');
      load();
    } catch { toast.error('Delete failed'); }
  };

  const isAttending = (event) => event.attendees?.some((a) => (a._id || a) === user?._id);
  const isPast = (event) => new Date(event.date) < new Date(new Date().setHours(0, 0, 0, 0));

  return (
    <AppLayout>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28 }}>
        <div>
          <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: 26, color: 'var(--text)' }}>Events & Sessions</h1>
          <p style={{ fontSize: 13, color: 'var(--text3)', marginTop: 5 }}>{events.length} upcoming events</p>
        </div>
        <button className={styles.createBtn} onClick={() => setShowCreate(!showCreate)}>+ Create Event</button>
      </div>

      {/* Filter */}
      <div className={styles.filterRow}>
        <button className={`${styles.filterBtn} ${!filterType ? styles.filterActive : ''}`} onClick={() => setFilterType('')}>All</button>
        {TYPES.map((t) => (
          <button key={t} className={`${styles.filterBtn} ${filterType === t ? styles.filterActive : ''}`}
            onClick={() => setFilterType(t)} style={filterType === t ? { borderColor: TYPE_COLORS[t], color: TYPE_COLORS[t] } : {}}>
            {TYPE_ICONS[t]} {t.replace('-', ' ')}
          </button>
        ))}
      </div>

      {/* Create Form */}
      {showCreate && (
        <div className={styles.createCard}>
          <div style={{ fontSize: 14, fontWeight: 500, marginBottom: 14 }}>Create New Event</div>
          <form onSubmit={handleCreate} className={styles.createForm}>
            <input placeholder="Event title *" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              {TYPES.map((t) => <option key={t} value={t}>{t.replace('-', ' ')}</option>)}
            </select>
            <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            <input type="time" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} placeholder="Start time *" />
            <input type="time" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} placeholder="End time" />
            <input placeholder="Subject (optional)" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
            <input placeholder="Location" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
            <input placeholder="Max attendees (0 = unlimited)" type="number" value={form.maxAttendees} onChange={(e) => setForm({ ...form, maxAttendees: e.target.value })} />
            <label className={styles.onlineLabel}>
              <input type="checkbox" checked={form.isOnline} onChange={(e) => setForm({ ...form, isOnline: e.target.checked })} /> Online event
            </label>
            {form.isOnline && <input placeholder="Meeting link" value={form.meetLink} onChange={(e) => setForm({ ...form, meetLink: e.target.value })} />}
            <textarea placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} style={{ gridColumn: 'span 2' }} />
            <button type="submit" disabled={loading} style={{ gridColumn: 'span 2' }}>{loading ? 'Creating...' : 'Create Event'}</button>
          </form>
        </div>
      )}

      {/* Events List */}
      <div className={styles.eventList}>
        {events.map((ev) => {
          const date = new Date(ev.date);
          const past = isPast(ev);
          return (
            <div key={ev._id} className={`${styles.eventCard} ${past ? styles.pastEvent : ''}`}>
              <div className={styles.dateSide} style={{ borderColor: TYPE_COLORS[ev.type] || 'var(--primary)' }}>
                <div className={styles.dateMonth}>{date.toLocaleDateString('en-GB', { month: 'short' })}</div>
                <div className={styles.dateDay}>{date.getDate()}</div>
                <div className={styles.dateWeekday}>{date.toLocaleDateString('en-GB', { weekday: 'short' })}</div>
              </div>
              <div className={styles.eventContent}>
                <div className={styles.eventTop}>
                  <span className={styles.eventType} style={{ color: TYPE_COLORS[ev.type] }}>
                    {TYPE_ICONS[ev.type]} {ev.type.replace('-', ' ')}
                  </span>
                  {ev.subject && <span className={styles.eventSubject}>{ev.subject}</span>}
                </div>
                <div className={styles.eventTitle}>{ev.title}</div>
                {ev.description && <div className={styles.eventDesc}>{ev.description}</div>}
                <div className={styles.eventMeta}>
                  <span>{ev.startTime}{ev.endTime ? ` - ${ev.endTime}` : ''}</span>
                  {ev.location && <span>{ev.isOnline ? 'Online' : ev.location}</span>}
                  <span>{ev.attendees?.length || 0}{ev.maxAttendees > 0 ? `/${ev.maxAttendees}` : ''} attending</span>
                  {ev.creator?.name && <span>by {ev.creator.name}</span>}
                </div>
                {ev.isOnline && ev.meetLink && isAttending(ev) && (
                  <a href={ev.meetLink} target="_blank" rel="noopener noreferrer" className={styles.meetLink}>Join Meeting</a>
                )}
              </div>
              <div className={styles.eventActions}>
                {!past && (
                  <button className={`${styles.rsvpBtn} ${isAttending(ev) ? styles.rsvpActive : ''}`}
                    onClick={() => handleRSVP(ev._id)}>
                    {isAttending(ev) ? 'Attending' : 'Join'}
                  </button>
                )}
                {ev.creator?._id === user?._id && (
                  <button className={styles.deleteBtn} onClick={() => handleDelete(ev._id)}>Delete</button>
                )}
              </div>
            </div>
          );
        })}
        {events.length === 0 && (
          <div style={{ textAlign: 'center', padding: 40, color: 'var(--text3)', fontSize: 13 }}>
            No upcoming events. Create one to get started!
          </div>
        )}
      </div>
    </AppLayout>
  );
}
