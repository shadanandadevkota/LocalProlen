import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useNavigate, useParams } from 'react-router-dom';
import { MapPin, List, PlusCircle, Shield, Menu, X, ChevronUp, MessageSquare, Share2, Filter, Search } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { Report, CATEGORIES, STATUS_COLORS, Status } from './types';
import { fetchReports, createReport, updateReport, deleteReport } from './services/reportService';
import { suggestCategory } from './services/aiService';
import emailjs from 'emailjs-com';

// Fix Leaflet icon issue
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
    iconUrl: icon,
    shadowUrl: iconShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});
L.Marker.prototype.options.icon = DefaultIcon;

export default function App() {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);

  useEffect(() => {
    loadReports();
  }, []);

  const loadReports = async () => {
    setLoading(true);
    try {
      const data = await fetchReports();
      setReports(data.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleUpvote = async (id: string) => {
    const report = reports.find(r => r.id === id);
    if (report) {
      const updated = await updateReport(id, { upvotes: report.upvotes + 1 });
      setReports(prev => prev.map(r => r.id === id ? updated : r));
    }
  };

  const handleStatusChange = async (id: string, newStatus: Status) => {
    const updated = await updateReport(id, { status: newStatus });
    setReports(prev => prev.map(r => r.id === id ? updated : r));
  };

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to delete this report?")) {
      await deleteReport(id);
      setReports(prev => prev.filter(r => r.id !== id));
    }
  };

  const handleAddComment = async (id: string, text: string) => {
    const report = reports.find(r => r.id === id);
    if (report && text.trim()) {
      const newComment = {
        id: Math.random().toString(36).substr(2, 9),
        author: "Citizen",
        text,
        createdAt: new Date().toISOString()
      };
      const updated = await updateReport(id, { comments: [...report.comments, newComment] });
      setReports(prev => prev.map(r => r.id === id ? updated : r));
      setSelectedReport(updated);
    }
  };

  return (
    <Router>
      <div className="min-h-screen bg-stone-50 text-stone-900 font-sans">
        {/* Navigation */}
        <nav className="sticky top-0 z-50 bg-white border-b border-stone-200 px-4 py-3">
          <div className="max-w-7xl mx-auto flex justify-between items-center">
            <Link to="/" className="flex items-center gap-2">
              <div className="bg-emerald-600 p-1.5 rounded-lg">
                <MapPin className="text-white w-6 h-6" />
              </div>
              <h1 className="text-xl font-bold tracking-tight text-emerald-900">FixMyStreet</h1>
            </Link>

            {/* Desktop Nav */}
            <div className="hidden md:flex items-center gap-6">
              <Link to="/" className="hover:text-emerald-600 transition font-medium">Home</Link>
              <Link to="/issues" className="hover:text-emerald-600 transition font-medium">Issues</Link>
              <Link 
                to="/submit"
                className="bg-emerald-600 text-white px-4 py-2 rounded-full font-medium hover:bg-emerald-700 transition flex items-center gap-2"
              >
                <PlusCircle size={18} />
                Report Issue
              </Link>
            </div>

            {/* Mobile Menu Toggle */}
            <button className="md:hidden" onClick={() => setIsMenuOpen(!isMenuOpen)}>
              {isMenuOpen ? <X /> : <Menu />}
            </button>
          </div>
        </nav>

        {/* Mobile Menu */}
        <AnimatePresence>
          {isMenuOpen && (
            <motion.div 
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="md:hidden fixed inset-0 z-40 bg-white pt-20 px-6"
            >
              <div className="flex flex-col gap-6 text-xl font-medium">
                <Link to="/" onClick={() => setIsMenuOpen(false)}>Home</Link>
                <Link to="/issues" onClick={() => setIsMenuOpen(false)}>Issues</Link>
                <Link 
                  to="/submit"
                  onClick={() => setIsMenuOpen(false)}
                  className="bg-emerald-600 text-white px-6 py-3 rounded-xl flex items-center justify-center gap-2"
                >
                  <PlusCircle size={20} />
                  Report Issue
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Content */}
        <main className="max-w-7xl mx-auto px-4 py-8">
          <Routes>
            <Route path="/" element={<HomePage reports={reports} onSelectReport={setSelectedReport} />} />
            <Route path="/submit" element={<SubmitPage onSubmitted={() => loadReports()} />} />
            <Route path="/issues" element={<IssuesPage reports={reports} onSelectReport={setSelectedReport} />} />
            <Route path="/admin" element={<AdminPage reports={reports} onStatusChange={handleStatusChange} onDelete={handleDelete} />} />
          </Routes>
        </main>

        {/* Footer */}
        <footer className="bg-stone-100 border-t border-stone-200 py-12 mt-20">
          <div className="max-w-7xl mx-auto px-4 grid grid-cols-1 md:grid-cols-3 gap-8">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <MapPin className="text-emerald-600 w-5 h-5" />
                <span className="font-bold text-lg">FixMyStreet</span>
              </div>
              <p className="text-stone-500 text-sm">
                Empowering citizens to improve their neighborhoods by reporting local infrastructure issues directly to authorities.
              </p>
            </div>
            <div>
              <h4 className="font-bold mb-4">Quick Links</h4>
              <ul className="text-stone-500 text-sm space-y-2">
                <li><Link to="/">Home</Link></li>
                <li><Link to="/issues">View All Issues</Link></li>
                <li><Link to="/submit">Report a Problem</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-bold mb-4">Contact</h4>
              <p className="text-stone-500 text-sm">
                Email: support@fixmystreet.local<br />
                Phone: +1 (555) 000-0000
              </p>
            </div>
          </div>
        </footer>

        {/* Report Detail Modal */}
        <AnimatePresence>
          {selectedReport && (
            <ReportDetailModal 
              report={selectedReport} 
              onClose={() => setSelectedReport(null)} 
              onUpvote={() => handleUpvote(selectedReport.id)}
              onAddComment={(text) => handleAddComment(selectedReport.id, text)}
            />
          )}
        </AnimatePresence>
      </div>
    </Router>
  );
}

// --- Sub-components ---

function HomePage({ reports, onSelectReport }: { reports: Report[], onSelectReport: (r: Report) => void }) {
  const navigate = useNavigate();
  return (
    <div className="space-y-12">
      {/* Hero */}
      <section className="text-center space-y-6 py-10">
        <motion.h2 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-4xl md:text-6xl font-black tracking-tight text-emerald-950"
        >
          Help improve your <span className="text-emerald-600">neighborhood.</span>
        </motion.h2>
        <p className="text-lg text-stone-600 max-w-2xl mx-auto">
          Report broken roads, garbage piles, or faulty street lights. We'll help you track the progress and get it fixed.
        </p>
        <div className="flex flex-col sm:flex-row justify-center gap-4">
          <button 
            onClick={() => navigate('/submit')}
            className="bg-emerald-600 text-white px-8 py-4 rounded-2xl font-bold text-lg hover:bg-emerald-700 transition-all hover:scale-105 shadow-xl shadow-emerald-200"
          >
            Report a Problem
          </button>
        </div>
      </section>

      {/* Map Section */}
      <section className="h-[500px] rounded-3xl overflow-hidden shadow-2xl border-4 border-white relative">
        <MapContainer center={[27.7172, 85.3240]} zoom={13} scrollWheelZoom={false}>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {reports.map(report => (
            <Marker 
              key={report.id} 
              position={[report.location.lat, report.location.lng]}
              eventHandlers={{
                click: () => onSelectReport(report)
              }}
            >
              <Popup>
                <div className="p-1">
                  <h3 className="font-bold">{report.title}</h3>
                  <p className="text-xs text-stone-500">{report.category}</p>
                  <div className={`mt-2 px-2 py-0.5 rounded text-[10px] text-white w-fit ${STATUS_COLORS[report.status]}`}>
                    {report.status}
                  </div>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
        <div className="absolute bottom-6 left-6 z-[1000] bg-white/90 backdrop-blur p-4 rounded-2xl shadow-lg border border-stone-200">
          <h4 className="text-xs font-bold uppercase tracking-widest text-stone-400 mb-3">Legend</h4>
          <div className="space-y-2">
            {Object.entries(STATUS_COLORS).map(([status, color]) => (
              <div key={status} className="flex items-center gap-2 text-sm">
                <div className={`w-3 h-3 rounded-full ${color}`} />
                <span>{status}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Latest Reports */}
      <section>
        <div className="flex justify-between items-end mb-8">
          <div>
            <h3 className="text-2xl font-bold">Latest Reports</h3>
            <p className="text-stone-500">See what's happening in your area</p>
          </div>
          <Link to="/issues" className="text-emerald-600 font-bold flex items-center gap-1 hover:underline">
            View All <ChevronUp className="rotate-90" size={16} />
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {reports.slice(0, 6).map(report => (
            <ReportCard key={report.id} report={report} onClick={() => onSelectReport(report)} />
          ))}
        </div>
      </section>
    </div>
  );
}

const ReportCard: React.FC<{ report: Report, onClick: () => void }> = ({ report, onClick }) => {
  return (
    <motion.div 
      whileHover={{ y: -5 }}
      onClick={onClick}
      className="bg-white rounded-3xl p-5 shadow-sm border border-stone-100 cursor-pointer hover:shadow-md transition-all group"
    >
      {report.photo && (
        <div className="aspect-video rounded-2xl overflow-hidden mb-4 bg-stone-100">
          <img src={report.photo} alt={report.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" referrerPolicy="no-referrer" />
        </div>
      )}
      <div className="space-y-3">
        <div className="flex justify-between items-start">
          <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-lg uppercase tracking-wider">
            {report.category}
          </span>
          <span className={`text-[10px] font-bold text-white px-2 py-1 rounded-lg uppercase ${STATUS_COLORS[report.status]}`}>
            {report.status}
          </span>
        </div>
        <h4 className="font-bold text-lg leading-tight group-hover:text-emerald-700 transition">{report.title}</h4>
        <p className="text-stone-500 text-sm line-clamp-2">{report.description}</p>
        <div className="flex items-center justify-between pt-4 border-t border-stone-50">
          <div className="flex items-center gap-3 text-stone-400">
            <div className="flex items-center gap-1">
              <ChevronUp size={16} />
              <span className="text-xs font-medium">{report.upvotes}</span>
            </div>
            <div className="flex items-center gap-1">
              <MessageSquare size={16} />
              <span className="text-xs font-medium">{report.comments.length}</span>
            </div>
          </div>
          <span className="text-[10px] text-stone-400 font-medium">
            {new Date(report.createdAt).toLocaleDateString()}
          </span>
        </div>
      </div>
    </motion.div>
  );
};

function SubmitPage({ onSubmitted }: { onSubmitted: () => void }) {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: '',
    contact: '',
    location: { lat: 27.7172, lng: 85.3240, address: '' }
  });
  const [photo, setPhoto] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isAiLoading, setIsAiLoading] = useState(false);

  const handleLocationSelect = (lat: number, lng: number) => {
    setFormData(prev => ({ ...prev, location: { ...prev.location, lat, lng } }));
  };

  const LocationPicker = () => {
    useMapEvents({
      click(e) {
        handleLocationSelect(e.latlng.lat, e.latlng.lng);
      },
    });
    return (
      <Marker position={[formData.location.lat, formData.location.lng]} />
    );
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhoto(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDescriptionBlur = async () => {
    if (formData.description.length > 10 && !formData.category) {
      setIsAiLoading(true);
      const suggested = await suggestCategory(formData.description);
      setFormData(prev => ({ ...prev, category: suggested }));
      setIsAiLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.description || !formData.category) return;

    setIsSubmitting(true);
    try {
      const report = await createReport({
        ...formData,
        photo: photo || undefined
      });

      // Send email via EmailJS
      // emailjs.send('YOUR_SERVICE_ID', 'YOUR_TEMPLATE_ID', {
      //   to_name: "Superadmin",
      //   from_name: formData.contact || "Citizen",
      //   message: `New Issue: ${formData.title}\nCategory: ${formData.category}\nDescription: ${formData.description}`,
      //   location: `${formData.location.lat}, ${formData.location.lng}`
      // }, 'YOUR_USER_ID');

      onSubmitted();
      navigate('/');
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-10 text-center">
        <h2 className="text-3xl font-bold mb-2">Report a New Problem</h2>
        <p className="text-stone-500">Provide details so we can help resolve it faster.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8 bg-white p-8 rounded-3xl border border-stone-100 shadow-sm">
        <div className="space-y-4">
          <label className="block">
            <span className="text-sm font-bold text-stone-700 mb-1 block">Title</span>
            <input 
              type="text" 
              required
              placeholder="e.g. Large pothole on Main Street"
              className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none transition"
              value={formData.title}
              onChange={e => setFormData({ ...formData, title: e.target.value })}
            />
          </label>

          <label className="block">
            <span className="text-sm font-bold text-stone-700 mb-1 block">Description</span>
            <textarea 
              required
              rows={4}
              placeholder="Describe the issue in detail..."
              className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none transition"
              value={formData.description}
              onChange={e => setFormData({ ...formData, description: e.target.value })}
              onBlur={handleDescriptionBlur}
            />
          </label>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-sm font-bold text-stone-700 mb-1 block flex items-center gap-2">
                Category
                {isAiLoading && <span className="text-[10px] text-emerald-600 animate-pulse">AI Categorizing...</span>}
              </span>
              <select 
                required
                className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:ring-2 focus:ring-emerald-500 outline-none transition"
                value={formData.category}
                onChange={e => setFormData({ ...formData, category: e.target.value })}
              >
                <option value="">Select a category</option>
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </label>

            <label className="block">
              <span className="text-sm font-bold text-stone-700 mb-1 block">Contact (Optional)</span>
              <input 
                type="text" 
                placeholder="Email or Phone"
                className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:ring-2 focus:ring-emerald-500 outline-none transition"
                value={formData.contact}
                onChange={e => setFormData({ ...formData, contact: e.target.value })}
              />
            </label>
          </div>
        </div>

        <div className="space-y-4">
          <span className="text-sm font-bold text-stone-700 block">Photo</span>
          <div className="flex items-center justify-center w-full">
            <label className="flex flex-col items-center justify-center w-full h-48 border-2 border-stone-200 border-dashed rounded-2xl cursor-pointer bg-stone-50 hover:bg-stone-100 transition relative overflow-hidden">
              {photo ? (
                <img src={photo} alt="Preview" className="w-full h-full object-cover" />
              ) : (
                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                  <PlusCircle className="w-8 h-8 text-stone-400 mb-2" />
                  <p className="text-sm text-stone-500">Click to upload or drag and drop</p>
                </div>
              )}
              <input type="file" className="hidden" accept="image/*" onChange={handlePhotoUpload} />
            </label>
          </div>
        </div>

        <div className="space-y-4">
          <span className="text-sm font-bold text-stone-700 block">Location (Click on map to pin)</span>
          <div className="h-64 rounded-2xl overflow-hidden border border-stone-200">
            <MapContainer center={[27.7172, 85.3240]} zoom={13} className="h-full">
              <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
              <LocationPicker />
            </MapContainer>
          </div>
          <p className="text-xs text-stone-400 italic">Lat: {formData.location.lat.toFixed(4)}, Lng: {formData.location.lng.toFixed(4)}</p>
        </div>

        <button 
          type="submit"
          disabled={isSubmitting}
          className="w-full bg-emerald-600 text-white py-4 rounded-2xl font-bold text-lg hover:bg-emerald-700 transition disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {isSubmitting ? "Submitting..." : "Submit Report"}
        </button>
      </form>
    </div>
  );
}

function IssuesPage({ reports, onSelectReport }: { reports: Report[], onSelectReport: (r: Report) => void }) {
  const [filter, setFilter] = useState({ category: '', status: '', search: '' });

  const filteredReports = reports.filter(r => {
    const matchesCategory = !filter.category || r.category === filter.category;
    const matchesStatus = !filter.status || r.status === filter.status;
    const matchesSearch = !filter.search || r.title.toLowerCase().includes(filter.search.toLowerCase()) || r.description.toLowerCase().includes(filter.search.toLowerCase());
    return matchesCategory && matchesStatus && matchesSearch;
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-3xl font-bold">All Issues</h2>
          <p className="text-stone-500">Browse and support reports in your community</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" size={18} />
            <input 
              type="text" 
              placeholder="Search issues..."
              className="pl-10 pr-4 py-2 rounded-xl border border-stone-200 outline-none focus:ring-2 focus:ring-emerald-500 w-64"
              value={filter.search}
              onChange={e => setFilter({ ...filter, search: e.target.value })}
            />
          </div>
          <select 
            className="px-4 py-2 rounded-xl border border-stone-200 outline-none focus:ring-2 focus:ring-emerald-500"
            value={filter.category}
            onChange={e => setFilter({ ...filter, category: e.target.value })}
          >
            <option value="">All Categories</option>
            {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <select 
            className="px-4 py-2 rounded-xl border border-stone-200 outline-none focus:ring-2 focus:ring-emerald-500"
            value={filter.status}
            onChange={e => setFilter({ ...filter, status: e.target.value })}
          >
            <option value="">All Statuses</option>
            {Object.keys(STATUS_COLORS).map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredReports.map(report => (
          <ReportCard key={report.id} report={report} onClick={() => onSelectReport(report)} />
        ))}
        {filteredReports.length === 0 && (
          <div className="col-span-full py-20 text-center text-stone-400">
            <Filter size={48} className="mx-auto mb-4 opacity-20" />
            <p className="text-xl font-medium">No reports found matching your filters.</p>
          </div>
        )}
      </div>
    </div>
  );
}

function ReportDetailModal({ report, onClose, onUpvote, onAddComment }: { report: Report, onClose: () => void, onUpvote: () => void, onAddComment: (text: string) => void }) {
  const [commentText, setCommentText] = useState('');

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: report.title,
        text: report.description,
        url: window.location.href,
      }).catch(console.error);
    } else {
      navigator.clipboard.writeText(window.location.href);
      // Simple visual feedback could be added here
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[2000] bg-stone-900/60 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <motion.div 
        initial={{ scale: 0.9, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.9, y: 20 }}
        className="bg-white rounded-[2rem] w-full max-w-4xl max-h-[90vh] overflow-y-auto shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-white/80 backdrop-blur px-6 py-4 border-b border-stone-100 flex justify-between items-center z-10">
          <div className="flex items-center gap-3">
            <span className={`px-3 py-1 rounded-full text-xs font-bold text-white ${STATUS_COLORS[report.status]}`}>
              {report.status}
            </span>
            <span className="text-stone-400 text-sm">{new Date(report.createdAt).toLocaleDateString()}</span>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-stone-100 rounded-full transition">
            <X size={24} />
          </button>
        </div>

        <div className="p-8 grid grid-cols-1 md:grid-cols-2 gap-10">
          <div className="space-y-6">
            {report.photo && (
              <div className="rounded-3xl overflow-hidden shadow-lg">
                <img src={report.photo} alt={report.title} className="w-full h-auto" referrerPolicy="no-referrer" />
              </div>
            )}
            <div className="h-64 rounded-3xl overflow-hidden border border-stone-100 shadow-inner">
              <MapContainer center={[report.location.lat, report.location.lng]} zoom={15} className="h-full">
                <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                <Marker position={[report.location.lat, report.location.lng]} />
              </MapContainer>
            </div>
          </div>

          <div className="space-y-6">
            <div>
              <span className="text-emerald-600 font-bold text-sm uppercase tracking-widest block mb-2">{report.category}</span>
              <h2 className="text-3xl font-black text-stone-900 leading-tight">{report.title}</h2>
            </div>

            <p className="text-stone-600 leading-relaxed whitespace-pre-wrap">{report.description}</p>

            <div className="flex items-center gap-4 pt-4">
              <button 
                onClick={(e) => { e.stopPropagation(); onUpvote(); }}
                className="flex items-center gap-2 bg-emerald-50 text-emerald-700 px-6 py-3 rounded-2xl font-bold hover:bg-emerald-100 transition"
              >
                <ChevronUp size={20} />
                Upvote ({report.upvotes})
              </button>
              <button 
                onClick={handleShare}
                className="flex items-center gap-2 bg-stone-50 text-stone-600 px-6 py-3 rounded-2xl font-bold hover:bg-stone-100 transition"
              >
                <Share2 size={20} />
                Share
              </button>
            </div>

            <div className="pt-10 border-t border-stone-100">
              <h3 className="font-bold text-xl mb-6 flex items-center gap-2">
                <MessageSquare size={20} />
                Comments ({report.comments.length})
              </h3>
              <div className="space-y-4">
                {report.comments.length > 0 ? (
                  report.comments.map(c => (
                    <div key={c.id} className="bg-stone-50 p-4 rounded-2xl">
                      <div className="flex justify-between mb-1">
                        <span className="font-bold text-sm">{c.author}</span>
                        <span className="text-[10px] text-stone-400">{new Date(c.createdAt).toLocaleDateString()}</span>
                      </div>
                      <p className="text-sm text-stone-600">{c.text}</p>
                    </div>
                  ))
                ) : (
                  <p className="text-stone-400 text-sm italic">No comments yet.</p>
                )}
                <div className="pt-4">
                  <textarea 
                    placeholder="Add a comment..."
                    className="w-full px-4 py-3 rounded-xl border border-stone-200 outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
                    rows={2}
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                  />
                  <button 
                    onClick={() => {
                      onAddComment(commentText);
                      setCommentText('');
                    }}
                    className="mt-2 bg-stone-900 text-white px-4 py-2 rounded-xl text-sm font-bold hover:bg-stone-800 transition"
                  >
                    Post Comment
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

function AdminPage({ reports, onStatusChange, onDelete }: { reports: Report[], onStatusChange: (id: string, s: Status) => void, onDelete: (id: string) => void }) {
  const [isAdmin, setIsAdmin] = useState(false);
  const [pass, setPass] = useState('');
  const [error, setError] = useState('');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (pass === 'admin123') {
      setIsAdmin(true);
    } else {
      setError('Invalid password');
    }
  };

  if (!isAdmin) {
    return (
      <div className="max-w-md mx-auto py-20">
        <div className="bg-white p-8 rounded-3xl border border-stone-100 shadow-xl text-center">
          <div className="bg-stone-100 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-6">
            <Shield className="text-stone-900" size={32} />
          </div>
          <h2 className="text-2xl font-bold mb-2">Admin Access</h2>
          <p className="text-stone-500 mb-8">Enter password to manage reports</p>
          <form onSubmit={handleLogin} className="space-y-4">
            <input 
              type="password" 
              placeholder="Password"
              className="w-full px-4 py-3 rounded-xl border border-stone-200 outline-none focus:ring-2 focus:ring-stone-900"
              value={pass}
              onChange={e => setPass(e.target.value)}
            />
            {error && <p className="text-red-500 text-xs">{error}</p>}
            <button type="submit" className="w-full bg-stone-900 text-white py-3 rounded-xl font-bold hover:bg-stone-800 transition">
              Login
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold">Admin Dashboard</h2>
          <p className="text-stone-500">Manage all reported issues</p>
        </div>
        <button onClick={() => setIsAdmin(false)} className="text-stone-400 hover:text-stone-900 transition font-medium">Logout</button>
      </div>

      <div className="bg-white rounded-3xl border border-stone-100 shadow-sm overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-stone-50 border-b border-stone-100">
              <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-stone-400">Report</th>
              <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-stone-400">Category</th>
              <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-stone-400">Status</th>
              <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-stone-400">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-50">
            {reports.map(report => (
              <tr key={report.id} className="hover:bg-stone-50/50 transition">
                <td className="px-6 py-4">
                  <div className="font-bold text-stone-900">{report.title}</div>
                  <div className="text-xs text-stone-400">{new Date(report.createdAt).toLocaleDateString()}</div>
                </td>
                <td className="px-6 py-4">
                  <span className="text-xs font-medium text-stone-600 bg-stone-100 px-2 py-1 rounded-lg">
                    {report.category}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <select 
                    className={`text-xs font-bold text-white px-2 py-1 rounded-lg outline-none cursor-pointer ${STATUS_COLORS[report.status]}`}
                    value={report.status}
                    onChange={e => onStatusChange(report.id, e.target.value as Status)}
                  >
                    {Object.keys(STATUS_COLORS).map(s => <option key={s} value={s} className="bg-white text-stone-900">{s}</option>)}
                  </select>
                </td>
                <td className="px-6 py-4">
                  <button 
                    onClick={() => onDelete(report.id)}
                    className="text-red-400 hover:text-red-600 transition p-2"
                  >
                    <X size={18} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

