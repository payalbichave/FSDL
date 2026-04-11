import { useState, useEffect, useRef } from 'react';
import AppLayout from '../components/layout/AppLayout';
import { fetchNotes, uploadNote, deleteNote, fetchSyllabusSubjects } from '../lib/api';
import { useAuth } from '../lib/AuthContext';
import toast from 'react-hot-toast';
import styles from '../styles/Notes.module.css';

// Short labels for filter chips — auto-generates from subject name if not in map
function shortLabel(subject) {
  const map = {
    'Engineering Mathematics-I': 'Math-I', 'Engineering Mathematics-II': 'Math-II',
    'Engineering Mathematics-III': 'Math-III', 'Engineering Mathematics-IV': 'Math-IV',
    'Engineering Physics-I': 'Phy-I', 'Engineering Physics-II': 'Phy-II',
    'Engineering Chemistry-I': 'Chem-I', 'Engineering Chemistry-II': 'Chem-II',
    'Data Structures': 'DS', 'Database Management System': 'DBMS',
    'Analysis of Algorithms': 'AoA', 'Operating System': 'OS',
    'Computer Network': 'CN', 'Software Engineering': 'SE',
    'Theoretical Computer Science': 'TCS', 'Artificial Intelligence': 'AI',
    'Cryptography & System Security': 'CSS', 'Discrete Structures & Graph Theory': 'DSGT',
    'Web Development Laboratory': 'Web Dev Lab', 'Full Stack Development Laboratory': 'FSD Lab',
    'Python Programming Laboratory': 'Python Lab',
  };
  if (map[subject]) return map[subject];
  // Fallback: first word or abbreviation
  const words = subject.split(/[\s\-&]+/).filter(Boolean);
  if (words.length <= 2) return subject;
  return words.map((w) => w[0]).join('').toUpperCase();
}

function tagClass(subject) {
  const s = (subject || '').toLowerCase().replace(/[\s\-&]+/g, '_');
  return s.substring(0, 12);
}

function fmtSize(bytes) {
  if (bytes > 1048576) return `${(bytes / 1048576).toFixed(1)} MB`;
  return `${(bytes / 1024).toFixed(0)} KB`;
}

export default function NotesPage() {
  const { user } = useAuth();
  const [notes, setNotes]     = useState([]);
  const [search, setSearch]   = useState('');
  const [filter, setFilter]   = useState('All');
  const [scope, setScope]     = useState('my');  // 'my' or 'department'
  const [subjects, setSubjects] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [form, setForm]       = useState({ title: '', subject: '', description: '' });
  const fileRef               = useRef(null);

  const loadNotes = () => {
    const params = {};
    if (scope === 'department') params.scope = 'department';
    fetchNotes(params)
      .then((res) => setNotes(res.data))
      .catch(() => {});
  };

  useEffect(() => { loadNotes(); }, [scope]);

  // Load syllabus-derived subjects
  useEffect(() => {
    let mounted = true;
    fetchSyllabusSubjects()
      .then((r) => {
        if (!mounted) return;
        const s = (r.data && r.data.subjects && r.data.subjects.length) ? r.data.subjects : ['General'];
        setSubjects(s);
        // set default subject in form if not set
        setForm((f) => ({ ...f, subject: f.subject || s[0] || '' }));
      })
      .catch(() => {});
    return () => { mounted = false; };
  }, []);

  const visible = notes.filter((n) => {
    const matchSub    = filter === 'All' || n.subject === filter;
    const matchSearch = n.title.toLowerCase().includes(search.toLowerCase()) ||
                        (n.description || '').toLowerCase().includes(search.toLowerCase());
    return matchSub && matchSearch;
  });

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (file) setSelectedFile(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer?.files?.[0];
    if (file) {
      setSelectedFile(file);
      // Also set on the input ref so FormData can use it
      const dt = new DataTransfer();
      dt.items.add(file);
      if (fileRef.current) fileRef.current.files = dt.files;
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    const file = selectedFile || fileRef.current?.files[0];
    if (!file) return toast.error('Please select a file');
    if (!form.title) return toast.error('Title is required');
    if (!form.subject) return toast.error('Subject is required');
    const fd = new FormData();
    fd.append('file', file);
    fd.append('title', form.title);
    fd.append('subject', form.subject);
    fd.append('description', form.description);
    try {
      setUploading(true);
      const { data } = await uploadNote(fd);
      setNotes((prev) => [data, ...prev]);
      toast.success('Note uploaded successfully!');
      setForm({ title: '', subject: subjects[0] || '', description: '' });
      setSelectedFile(null);
      if (fileRef.current) fileRef.current.value = '';
    } catch (err) {
      const msg = err?.response?.data?.message || err?.message || 'Upload failed -- check your connection';
      toast.error(msg);
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async (noteId, title) => {
    try {
      const token = localStorage.getItem('cc_token');
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'}/notes/${noteId}/download`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Download failed');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      // Use content-disposition filename if available, else use title
      const cd = res.headers.get('content-disposition');
      const match = cd && cd.match(/filename="?(.+?)"?$/);
      a.download = match ? match[1] : `${title || 'note'}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      toast.error('Download failed');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this note?')) return;
    try {
      await deleteNote(id);
      setNotes((prev) => prev.filter((n) => n._id !== id));
      toast.success('Note deleted');
    } catch {
      toast.error('Delete failed');
    }
  };

  const deptShort = user?.department ? user.department.split(' ').map(w => w[0]).join('') : '';

  return (
    <AppLayout>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28 }}>
        <div>
          <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: 26, color: 'var(--text)' }}>
            {scope === 'my' ? 'My Notes' : `${deptShort} - Sem ${user?.semester} Notes`}
          </h1>
          <p style={{ fontSize: 13, color: 'var(--text3)', marginTop: 5 }}>
            {visible.length} notes {scope === 'department' ? `from ${user?.department || 'your department'}` : `across ${subjects.length} subjects`}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <div style={{ display: 'flex', background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 8, overflow: 'hidden' }}>
            <button onClick={() => setScope('my')}
              style={{ padding: '8px 14px', fontSize: 12, border: 'none', cursor: 'pointer', fontFamily: 'inherit',
                background: scope === 'my' ? 'rgba(167,49,33,0.15)' : 'transparent',
                color: scope === 'my' ? 'var(--primary)' : 'var(--text3)' }}>
              My Notes
            </button>
            <button onClick={() => setScope('department')}
              style={{ padding: '8px 14px', fontSize: 12, border: 'none', cursor: 'pointer', fontFamily: 'inherit',
                borderLeft: '1px solid var(--border)',
                background: scope === 'department' ? 'rgba(0,201,167,0.15)' : 'transparent',
                color: scope === 'department' ? 'var(--teal)' : 'var(--text3)' }}>
              Department
            </button>
          </div>
          <a href="#upload" style={{ padding: '9px 18px', background: 'var(--primary)', color: '#fff', borderRadius: 8, fontSize: 13, fontWeight: 500, textDecoration: 'none' }}>+ Upload Note</a>
        </div>
      </div>

      {/* Search + Filter */}
      <div className={styles.searchBar}>
        <span style={{ color: 'var(--text3)', fontSize: 16 }}>{'\u2315'}</span>
        <input placeholder="Search by title, subject or keyword..." value={search} onChange={(e) => setSearch(e.target.value)} />
        <div style={{ display: 'flex', gap: 6 }}>
          {['All', ...subjects].map((f) => (
            <button key={f} className={`${styles.chip} ${filter === f ? styles.chipActive : ''}`} onClick={() => setFilter(f)}>{f === 'All' ? 'All' : shortLabel(f)}</button>
          ))}
        </div>
      </div>

      {/* Notes Grid */}
      <div className={styles.grid}>
        {visible.map((note) => (
          <div key={note._id} className={styles.card}>
            <div className={styles.tag}>{shortLabel(note.subject)}</div>
            <div className={styles.noteTitle}>{note.title}</div>
            <div className={styles.noteDesc}>{note.description}</div>
            {scope === 'department' && note.userId?.name && (
              <div style={{ fontSize: 11, color: 'var(--primary)', marginBottom: 6 }}>by {note.userId.name}</div>
            )}
            <div className={styles.meta}>
              <span>{note.fileType === 'image' ? 'Image' : note.fileType === 'text' ? 'Text' : 'PDF'}</span>
              <span>-</span><span>{fmtSize(note.fileSize)}</span>
              <span>-</span><span>{new Date(note.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span>
              <button onClick={() => handleDownload(note._id, note.title)}
                style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--primary)', fontSize: 12 }}>Download</button>
              {(scope === 'my' || note.userId?._id === user?._id) && (
                <button onClick={() => handleDelete(note._id)} style={{ marginLeft: 8, background: 'none', border: 'none', cursor: 'pointer', color: 'var(--coral)', fontSize: 12 }}>Delete</button>
              )}
            </div>
          </div>
        ))}
        {visible.length === 0 && (
          <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: 40, color: 'var(--text3)', fontSize: 13 }}>
            {scope === 'department'
              ? 'No notes from your department yet. Be the first to upload!'
              : 'No notes found. Try a different search or filter.'}
          </div>
        )}
      </div>

      {/* Upload Form */}
      <div id="upload" className={styles.uploadCard}>
        <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--text)', marginBottom: 4 }}>Upload New Note</div>
        <div style={{ fontSize: 11, color: 'var(--text3)', marginBottom: 16 }}>
          Auto-tagged: {user?.department || 'No dept'} - Semester {user?.semester || '?'}
        </div>
        <form onSubmit={handleUpload}>
          <div
            className={styles.uploadZone}
            onClick={() => fileRef.current?.click()}
            onDrop={handleDrop}
            onDragOver={(e) => e.preventDefault()}
            style={selectedFile ? { borderColor: 'var(--primary)', background: 'rgba(167,49,33,0.04)' } : {}}
          >
            {selectedFile ? (
              <>
                <div style={{ fontSize: 22, marginBottom: 6 }}>&#128206;</div>
                <div style={{ fontSize: 13.5, color: 'var(--text)', fontWeight: 500 }}>{selectedFile.name}</div>
                <div style={{ fontSize: 11.5, color: 'var(--text3)', marginTop: 3 }}>{fmtSize(selectedFile.size)} - Click to change file</div>
              </>
            ) : (
              <>
                <div style={{ fontSize: 28, marginBottom: 8 }}>{'\u2B06'}</div>
                <div style={{ fontSize: 13.5, color: 'var(--text2)', fontWeight: 500 }}>Drag & drop or click to browse</div>
                <div style={{ fontSize: 11.5, color: 'var(--text3)', marginTop: 3 }}>PDF, Images, Text - Max 50 MB</div>
              </>
            )}
            <input ref={fileRef} type="file" accept=".pdf,.jpg,.jpeg,.png,.gif,.txt" style={{ display: 'none' }} onChange={handleFileSelect} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginBottom: 14 }}>
            <div>
              <label className={styles.formLabel}>Title</label>
              <input className={styles.formInput} placeholder="Note title..." value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </div>
            <div>
              <label className={styles.formLabel}>Subject</label>
              <select className={styles.formInput} value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })}>
                {subjects.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className={styles.formLabel}>Description</label>
              <input className={styles.formInput} placeholder="Brief description..." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
          </div>
          <button className={styles.submitBtn} type="submit" disabled={uploading}>{uploading ? 'Uploading...' : 'Upload Note'}</button>
        </form>
      </div>
    </AppLayout>
  );
}
