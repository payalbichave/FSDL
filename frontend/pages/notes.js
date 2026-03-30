import { useState, useEffect, useRef } from 'react';
import AppLayout from '../components/layout/AppLayout';
import { fetchNotes, uploadNote, deleteNote } from '../lib/api';
import toast from 'react-hot-toast';
import styles from '../styles/Notes.module.css';

const SUBJECTS = ['Computer Science', 'Mathematics', 'Physics', 'English', 'Statistics'];
const TAG_MAP   = { 'Computer Science': 'cs', Mathematics: 'math', Physics: 'phy', English: 'eng', Statistics: 'stat' };
const TAG_LABEL = { 'Computer Science': '📘 Computer Science', Mathematics: '∑ Mathematics', Physics: '⚗ Physics', English: '✍ English', Statistics: '📊 Statistics' };

const DEMO_NOTES = [
  { _id: '1', title: 'Operating Systems — Memory Management',   subject: 'Computer Science', description: 'Paging, segmentation, virtual memory, TLBs.',          fileType: 'pdf',   fileSize: 2516582, createdAt: '2026-03-28' },
  { _id: '2', title: 'Linear Algebra — Eigenvalues',            subject: 'Mathematics',      description: 'Characteristic polynomials, diagonalisation, PCA.',     fileType: 'pdf',   fileSize: 1887437, createdAt: '2026-03-25' },
  { _id: '3', title: 'Quantum Mechanics — Wave Functions',      subject: 'Physics',          description: 'Schrödinger equation, probability density.',            fileType: 'image', fileSize: 4300000, createdAt: '2026-03-22' },
  { _id: '4', title: 'Data Structures — Graph Algorithms',     subject: 'Computer Science', description: 'BFS, DFS, Dijkstra, Bellman-Ford, topological sort.',    fileType: 'pdf',   fileSize: 3355443, createdAt: '2026-03-20' },
  { _id: '5', title: 'Technical Writing — Report Structure',   subject: 'English',          description: 'Abstract, intro, methodology, results, discussion.',      fileType: 'text',  fileSize:  629145, createdAt: '2026-03-18' },
  { _id: '6', title: 'Probability Theory — Bayesian Methods',  subject: 'Statistics',       description: 'Bayes theorem, prior/posterior, Naive Bayes.',           fileType: 'pdf',   fileSize: 3040174, createdAt: '2026-03-15' },
];

function fmtSize(bytes) {
  if (bytes > 1048576) return `${(bytes / 1048576).toFixed(1)} MB`;
  return `${(bytes / 1024).toFixed(0)} KB`;
}

export default function NotesPage() {
  const [notes, setNotes]     = useState(DEMO_NOTES);
  const [search, setSearch]   = useState('');
  const [filter, setFilter]   = useState('All');
  const [uploading, setUploading] = useState(false);
  const [form, setForm]       = useState({ title: '', subject: SUBJECTS[0], description: '' });
  const fileRef               = useRef(null);

  useEffect(() => {
    fetchNotes()
      .then((res) => { if (res.data.length) setNotes(res.data); })
      .catch(() => {});
  }, []);

  const visible = notes.filter((n) => {
    const matchSub    = filter === 'All' || n.subject === filter;
    const matchSearch = n.title.toLowerCase().includes(search.toLowerCase()) ||
                        n.description.toLowerCase().includes(search.toLowerCase());
    return matchSub && matchSearch;
  });

  const handleUpload = async (e) => {
    e.preventDefault();
    const file = fileRef.current?.files[0];
    if (!file) return toast.error('Please select a file');
    if (!form.title) return toast.error('Title is required');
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
      setForm({ title: '', subject: SUBJECTS[0], description: '' });
      if (fileRef.current) fileRef.current.value = '';
    } catch {
      toast.error('Upload failed — check your connection');
    } finally {
      setUploading(false);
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

  return (
    <AppLayout>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28 }}>
        <div>
          <h1 style={{ fontFamily: "'DM Serif Display', serif", fontSize: 26, color: 'var(--text)' }}>My Notes</h1>
          <p style={{ fontSize: 13, color: 'var(--text3)', marginTop: 5 }}>{notes.length} files across {SUBJECTS.length} subjects</p>
        </div>
        <a href="#upload" style={{ padding: '9px 18px', background: 'var(--accent)', color: '#fff', borderRadius: 8, fontSize: 13, fontWeight: 500, textDecoration: 'none' }}>+ Upload Note</a>
      </div>

      {/* Search + Filter */}
      <div className={styles.searchBar}>
        <span style={{ color: 'var(--text3)', fontSize: 16 }}>⌕</span>
        <input placeholder="Search by title, subject or keyword…" value={search} onChange={(e) => setSearch(e.target.value)} />
        <div style={{ display: 'flex', gap: 6 }}>
          {['All', ...SUBJECTS.map((s) => s.split(' ')[0])].map((f, i) => {
            const full = f === 'All' ? 'All' : SUBJECTS[i - 1];
            return (
              <button key={f} className={`${styles.chip} ${filter === full ? styles.chipActive : ''}`} onClick={() => setFilter(full)}>{f}</button>
            );
          })}
        </div>
      </div>

      {/* Notes Grid */}
      <div className={styles.grid}>
        {visible.map((note) => (
          <div key={note._id} className={styles.card}>
            <div className={`${styles.tag} ${styles['tag_' + TAG_MAP[note.subject]]}`}>{TAG_LABEL[note.subject]}</div>
            <div className={styles.noteTitle}>{note.title}</div>
            <div className={styles.noteDesc}>{note.description}</div>
            <div className={styles.meta}>
              <span>{note.fileType === 'image' ? '🖼 Image' : note.fileType === 'text' ? '📝 Text' : '📄 PDF'}</span>
              <span>·</span><span>{fmtSize(note.fileSize)}</span>
              <span>·</span><span>{new Date(note.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span>
              <button onClick={() => handleDelete(note._id)} style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--coral)', fontSize: 12 }}>Delete</button>
            </div>
          </div>
        ))}
        {visible.length === 0 && (
          <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: 40, color: 'var(--text3)', fontSize: 13 }}>No notes found. Try a different search or filter.</div>
        )}
      </div>

      {/* Upload Form */}
      <div id="upload" className={styles.uploadCard}>
        <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--text)', marginBottom: 16 }}>Upload New Note</div>
        <form onSubmit={handleUpload}>
          <div className={styles.uploadZone} onClick={() => fileRef.current?.click()}>
            <div style={{ fontSize: 28, marginBottom: 8 }}>⬆</div>
            <div style={{ fontSize: 13.5, color: 'var(--text2)', fontWeight: 500 }}>Drag & drop or click to browse</div>
            <div style={{ fontSize: 11.5, color: 'var(--text3)', marginTop: 3 }}>PDF, Images, Text · Max 50 MB</div>
            <input ref={fileRef} type="file" accept=".pdf,.jpg,.jpeg,.png,.gif,.txt" style={{ display: 'none' }} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginBottom: 14 }}>
            <div>
              <label className={styles.formLabel}>Title</label>
              <input className={styles.formInput} placeholder="Note title…" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </div>
            <div>
              <label className={styles.formLabel}>Subject</label>
              <select className={styles.formInput} value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })}>
                {SUBJECTS.map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className={styles.formLabel}>Description</label>
              <input className={styles.formInput} placeholder="Brief description…" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
          </div>
          <button className={styles.submitBtn} type="submit" disabled={uploading}>{uploading ? 'Uploading…' : 'Upload Note'}</button>
        </form>
      </div>
    </AppLayout>
  );
}
