import { useState, useEffect, useCallback } from 'react';
import AppLayout from '../components/layout/AppLayout';
import { fetchResources, createResource, reviewResource, seedFCRIT, searchOpenLibrary } from '../lib/api';
import { useAuth } from '../lib/AuthContext';
import toast from 'react-hot-toast';
import styles from '../styles/Library.module.css';

const SUBJECTS = ['Computer Science', 'Mathematics', 'Electronics', 'Mechanical', 'General Engineering', 'Humanities', 'English'];
const TYPES = ['book', 'ebook', 'article', 'video', 'paper', 'journal'];
const TYPE_ICONS = { book: '\u{1F4D6}', ebook: '\u{1F4F1}', article: '\u{1F4DD}', video: '\u{1F3AC}', paper: '\u{1F4C4}', journal: '\u{1F4DA}' };

// Syllabus-aligned suggestions per department
const DEPT_SUGGESTIONS = {
  'Computer Engineering': [
    'Data Structures and Algorithms', 'Operating Systems', 'Computer Networks',
    'Database Management Systems', 'Cryptography and Network Security', 'Artificial Intelligence',
    'Software Engineering', 'Discrete Mathematics', 'Theory of Computation',
    'Web Development', 'Python Programming', 'Machine Learning',
  ],
  'Information Technology': [
    'Data Structures', 'Computer Networks', 'Database Systems',
    'Web Technologies', 'Cloud Computing', 'Information Security',
    'Software Engineering', 'Machine Learning', 'Operating Systems',
  ],
  'Electronics and Telecommunication Engineering': [
    'Signals and Systems', 'Digital Electronics', 'Communication Systems',
    'Embedded Systems', 'VLSI Design', 'Control Systems',
    'Digital Signal Processing', 'Microprocessors', 'Antenna Theory',
  ],
  'Mechanical Engineering': [
    'Engineering Mechanics', 'Thermodynamics', 'Fluid Mechanics',
    'Manufacturing Processes', 'Machine Design', 'Heat Transfer',
    'Strength of Materials', 'CAD/CAM', 'Robotics',
  ],
  default: [
    'Engineering Mathematics', 'Physics', 'Chemistry',
    'Programming', 'Data Structures', 'Computer Science',
  ],
};

function Stars({ rating, onRate }) {
  return (
    <div className={styles.stars}>
      {[1, 2, 3, 4, 5].map((s) => (
        <span key={s} className={`${styles.star} ${s <= rating ? styles.starFilled : ''}`}
          onClick={() => onRate && onRate(s)} style={onRate ? { cursor: 'pointer' } : {}}>
          {s <= rating ? '\u2605' : '\u2606'}
        </span>
      ))}
    </div>
  );
}

export default function LibraryPage() {
  const { user } = useAuth();
  const suggestions = DEPT_SUGGESTIONS[user?.department] || DEPT_SUGGESTIONS.default;

  // Local resources
  const [resources, setResources] = useState([]);
  const [totalLocal, setTotalLocal] = useState(0);
  const [localPage, setLocalPage] = useState(1);
  const [search, setSearch] = useState('');
  const [filterSubject, setFilterSubject] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterFCRIT, setFilterFCRIT] = useState(false);
  const [sort, setSort] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [reviewModal, setReviewModal] = useState(null);
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: '' });
  const [form, setForm] = useState({ title: '', author: '', type: 'book', subject: SUBJECTS[0], description: '', url: '', isbn: '', tags: '' });
  const [loading, setLoading] = useState(false);
  const [seeded, setSeeded] = useState(false);

  // Open Library
  const [tab, setTab] = useState('local'); // 'local' or 'explore'
  const [olSearch, setOlSearch] = useState('');
  const [olBooks, setOlBooks] = useState([]);
  const [olTotal, setOlTotal] = useState(0);
  const [olPage, setOlPage] = useState(1);
  const [olLoading, setOlLoading] = useState(false);

  const loadLocal = useCallback(() => {
    const params = { page: localPage, limit: 30 };
    if (search) params.search = search;
    if (filterSubject) params.subject = filterSubject;
    if (filterType) params.type = filterType;
    if (filterFCRIT) params.fcrit = 'true';
    if (sort) params.sort = sort;
    fetchResources(params).then((r) => {
      setResources(r.data.resources || r.data);
      setTotalLocal(r.data.total || 0);
    }).catch(() => {});
  }, [localPage, search, filterSubject, filterType, filterFCRIT, sort]);

  useEffect(() => { if (tab === 'local') loadLocal(); }, [loadLocal, tab]);

  // Debounced local search
  useEffect(() => {
    if (tab !== 'local') return;
    setLocalPage(1);
    const t = setTimeout(() => loadLocal(), 300);
    return () => clearTimeout(t);
  }, [search]);

  const searchOL = useCallback(async (query, page = 1) => {
    if (!query) return;
    setOlLoading(true);
    try {
      const { data } = await searchOpenLibrary({ q: query, page });
      setOlBooks(data.books || []);
      setOlTotal(data.total || 0);
      setOlPage(page);
    } catch { toast.error('Open Library search failed'); }
    finally { setOlLoading(false); }
  }, []);

  // Auto-search when switching to Explore tab
  useEffect(() => {
    if (tab === 'explore' && olBooks.length === 0 && !olLoading) {
      const defaultQuery = suggestions[0] || 'Computer Science';
      setOlSearch(defaultQuery);
      searchOL(defaultQuery, 1);
    }
  }, [tab]);

  const handleOlSearch = (e) => {
    e?.preventDefault?.();
    if (olSearch.trim()) searchOL(olSearch.trim(), 1);
  };

  const handleSeed = async () => {
    try {
      const { data } = await seedFCRIT();
      toast.success(data.message);
      setSeeded(true);
      loadLocal();
    } catch { toast.error('Seed failed'); }
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!form.title) return toast.error('Title is required');
    setLoading(true);
    try {
      await createResource({ ...form, tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean) });
      toast.success('Resource added!');
      setForm({ title: '', author: '', type: 'book', subject: SUBJECTS[0], description: '', url: '', isbn: '', tags: '' });
      setShowAdd(false);
      loadLocal();
    } catch { toast.error('Failed to add resource'); }
    finally { setLoading(false); }
  };

  const handleReview = async () => {
    if (!reviewModal) return;
    try {
      await reviewResource(reviewModal, reviewForm);
      toast.success('Review submitted!');
      setReviewModal(null);
      setReviewForm({ rating: 5, comment: '' });
      loadLocal();
    } catch { toast.error('Review failed'); }
  };

  const openResource = (r) => {
    if (r.url) {
      window.open(r.url, '_blank', 'noopener,noreferrer');
    } else if (r.isbn) {
      window.open(`https://openlibrary.org/isbn/${r.isbn}`, '_blank', 'noopener,noreferrer');
    }
  };

  const localPages = Math.ceil(totalLocal / 30);
  const olPages = Math.ceil(olTotal / 20);

  return (
    <AppLayout>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28 }}>
        <div>
          <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: 26, color: 'var(--text)' }}>Resource Library</h1>
          <p style={{ fontSize: 13, color: 'var(--text3)', marginTop: 5 }}>
            {tab === 'local' ? `${totalLocal} resources` : `${olTotal.toLocaleString()} books found`} · FCRIT Library + Open Library
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {tab === 'local' && !seeded && <button className={styles.seedBtn} onClick={handleSeed}>Seed FCRIT Data</button>}
          {tab === 'local' && <button className={styles.addBtn} onClick={() => setShowAdd(!showAdd)}>+ Add Resource</button>}
        </div>
      </div>

      {/* Tabs */}
      <div className={styles.tabRow}>
        <button className={`${styles.tabBtn} ${tab === 'local' ? styles.tabActive : ''}`} onClick={() => setTab('local')}>
          FCRIT Library
        </button>
        <button className={`${styles.tabBtn} ${tab === 'explore' ? styles.tabActive : ''}`} onClick={() => setTab('explore')}>
          Explore Books (24M+)
        </button>
      </div>

      {tab === 'local' ? (
        <>
          {/* Local Search & Filters */}
          <div className={styles.filterBar}>
            <div className={styles.searchWrap}>
              <span style={{ color: 'var(--text3)' }}>{'\u2315'}</span>
              <input placeholder="Search books, articles, videos..." value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <select value={filterSubject} onChange={(e) => { setFilterSubject(e.target.value); setLocalPage(1); }}>
              <option value="">All Subjects</option>
              {SUBJECTS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <select value={filterType} onChange={(e) => { setFilterType(e.target.value); setLocalPage(1); }}>
              <option value="">All Types</option>
              {TYPES.map((t) => <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
            </select>
            <select value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="">Newest</option>
              <option value="rating">Top Rated</option>
              <option value="title">A-Z</option>
            </select>
            <button className={`${styles.fcritToggle} ${filterFCRIT ? styles.fcritActive : ''}`} onClick={() => { setFilterFCRIT(!filterFCRIT); setLocalPage(1); }}>
              FCRIT Only
            </button>
          </div>

          {/* Add Resource Form */}
          {showAdd && (
            <div className={styles.addCard}>
              <div style={{ fontSize: 14, fontWeight: 500, marginBottom: 14 }}>Add New Resource</div>
              <form onSubmit={handleAdd} className={styles.addForm}>
                <input placeholder="Title *" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
                <input placeholder="Author" value={form.author} onChange={(e) => setForm({ ...form, author: e.target.value })} />
                <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                  {TYPES.map((t) => <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
                </select>
                <select value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })}>
                  {SUBJECTS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                <input placeholder="URL (optional)" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} style={{ gridColumn: 'span 2' }} />
                <input placeholder="ISBN (optional)" value={form.isbn} onChange={(e) => setForm({ ...form, isbn: e.target.value })} />
                <input placeholder="Tags (comma-separated)" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} />
                <textarea placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} style={{ gridColumn: 'span 2' }} />
                <button type="submit" disabled={loading} style={{ gridColumn: 'span 2' }}>{loading ? 'Adding...' : 'Add Resource'}</button>
              </form>
            </div>
          )}

          {/* Local Resource Grid */}
          <div className={styles.grid}>
            {resources.map((r) => (
              <div key={r._id} className={styles.card} onClick={() => openResource(r)} style={{ cursor: r.url || r.isbn ? 'pointer' : 'default' }}>
                <div className={styles.cardHeader}>
                  <span className={styles.typeIcon}>{TYPE_ICONS[r.type] || '\u{1F4D6}'}</span>
                  <span className={`${styles.typeBadge} ${styles['type_' + r.type]}`}>{r.type}</span>
                  {r.isFCRIT && <span className={styles.fcritBadge}>FCRIT</span>}
                </div>
                <div className={styles.cardTitle}>{r.title}</div>
                {r.author && <div className={styles.cardAuthor}>by {r.author}</div>}
                <div className={styles.cardDesc}>{r.description}</div>
                <div className={styles.cardTags}>
                  {r.tags?.slice(0, 4).map((t) => <span key={t} className={styles.tag}>{t}</span>)}
                </div>
                <div className={styles.cardFooter}>
                  <Stars rating={Math.round(r.avgRating)} />
                  <span className={styles.ratingText}>{r.avgRating > 0 ? r.avgRating.toFixed(1) : 'No ratings'} ({r.totalRatings})</span>
                  {r.isFCRIT && r.shelfLocation && <span className={styles.shelf}>Shelf: {r.shelfLocation}</span>}
                </div>
                <div className={styles.cardActions}>
                  {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className={styles.linkBtn} onClick={(e) => e.stopPropagation()}>Open Link</a>}
                  {r.isbn && !r.url && <a href={`https://openlibrary.org/isbn/${r.isbn}`} target="_blank" rel="noopener noreferrer" className={styles.linkBtn} onClick={(e) => e.stopPropagation()}>View Book</a>}
                  <button className={styles.reviewBtn} onClick={(e) => { e.stopPropagation(); setReviewModal(r._id); }}>Rate</button>
                </div>
              </div>
            ))}
            {resources.length === 0 && (
              <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: 40, color: 'var(--text3)', fontSize: 13 }}>
                No resources found. Try "Seed FCRIT Data" to load library resources.
              </div>
            )}
          </div>

          {/* Pagination */}
          {localPages > 1 && (
            <div className={styles.pagination}>
              <button disabled={localPage <= 1} onClick={() => setLocalPage(localPage - 1)}>Prev</button>
              <span>Page {localPage} of {localPages}</span>
              <button disabled={localPage >= localPages} onClick={() => setLocalPage(localPage + 1)}>Next</button>
            </div>
          )}
        </>
      ) : (
        <>
          {/* Open Library Search */}
          <form onSubmit={handleOlSearch} className={styles.filterBar}>
            <div className={styles.searchWrap} style={{ flex: 1 }}>
              <span style={{ color: 'var(--text3)' }}>{'\u2315'}</span>
              <input placeholder="Search 24M+ books on Open Library..." value={olSearch} onChange={(e) => setOlSearch(e.target.value)} />
            </div>
            <button type="submit" className={styles.addBtn} disabled={olLoading}>{olLoading ? 'Searching...' : 'Search'}</button>
          </form>

          {/* Quick suggestions */}
          {olBooks.length === 0 && !olLoading && (
            <div style={{ marginBottom: 20 }}>
              <div style={{ fontSize: 11, color: 'var(--text3)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Quick Search</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {suggestions.map((s) => (
                  <button key={s} className={styles.suggestionBtn} onClick={() => { setOlSearch(s); searchOL(s, 1); }}>{s}</button>
                ))}
              </div>
            </div>
          )}

          {/* Open Library Results */}
          {olLoading && (
            <div style={{ textAlign: 'center', padding: 40, color: 'var(--text3)' }}>Searching Open Library...</div>
          )}

          <div className={styles.grid}>
            {olBooks.map((b) => (
              <a key={b.olKey} href={b.url} target="_blank" rel="noopener noreferrer" className={styles.card} style={{ textDecoration: 'none', cursor: 'pointer' }}>
                <div className={styles.cardHeader}>
                  {b.coverUrl ? (
                    <img src={b.coverUrl} alt="" className={styles.bookCover} />
                  ) : (
                    <span className={styles.typeIcon}>{'\u{1F4D6}'}</span>
                  )}
                  <div style={{ flex: 1 }}>
                    <div className={styles.cardTitle} style={{ marginBottom: 2 }}>{b.title}</div>
                    {b.author && <div className={styles.cardAuthor}>by {b.author}</div>}
                  </div>
                </div>
                <div className={styles.olMeta}>
                  {b.year && <span>Published: {b.year}</span>}
                  {b.pages && <span>{b.pages} pages</span>}
                  {b.rating && <span>Rating: {b.rating}/5</span>}
                </div>
                {b.subjects.length > 0 && (
                  <div className={styles.cardTags}>
                    {b.subjects.map((s) => <span key={s} className={styles.tag}>{s}</span>)}
                  </div>
                )}
                <div className={styles.cardActions}>
                  <span className={styles.linkBtn}>Open on Open Library</span>
                </div>
              </a>
            ))}
          </div>

          {/* OL Pagination */}
          {olPages > 1 && (
            <div className={styles.pagination}>
              <button disabled={olPage <= 1 || olLoading} onClick={() => searchOL(olSearch, olPage - 1)}>Prev</button>
              <span>Page {olPage} of {Math.min(olPages, 100)}{olPages > 100 ? '+' : ''}</span>
              <button disabled={olPage >= olPages || olLoading} onClick={() => searchOL(olSearch, olPage + 1)}>Next</button>
            </div>
          )}
        </>
      )}

      {/* Review Modal */}
      {reviewModal && (
        <div className={styles.modalOverlay} onClick={() => setReviewModal(null)}>
          <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
            <h3>Rate this Resource</h3>
            <Stars rating={reviewForm.rating} onRate={(r) => setReviewForm({ ...reviewForm, rating: r })} />
            <textarea placeholder="Comment (optional)" value={reviewForm.comment}
              onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })} />
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button onClick={() => setReviewModal(null)} className={styles.cancelBtn}>Cancel</button>
              <button onClick={handleReview} className={styles.submitBtn}>Submit</button>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
