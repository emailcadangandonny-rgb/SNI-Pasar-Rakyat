import React, { useState, useMemo } from 'react';
import {
  Search, ShieldCheck, Table2, GitCompareArrows,
  BookOpen, Menu, X, Copy, Check, ExternalLink, LogIn,
  PieChart, FileSpreadsheet, FileText, Printer,
  PanelLeftClose, PanelLeftOpen, Award, Info, AlertTriangle
} from 'lucide-react';
import masterData from './data/master-sni.json';
import { exportToExcel, exportToWord, cleanNormaText } from './utils/exportHelper';

const APP2_GAP_ANALYSIS_URL = import.meta.env.VITE_APP2_URL || '';
const SHOW_GAP_ANALYSIS_LINK = Boolean(APP2_GAP_ANALYSIS_URL);

const MUTU_3_NOS = new Set([
  '2', '3', '4', '4a', '4b', '4c', '4d',
  '11', '16', '17', '18', '22', '25', '26',
  '32', '33', '35', '36', '37', '38', '43', '44', '45', '47',
  '50', '51', '53', '54', '56', '57', '58'
]);

export function isSyaratMutu3(no) {
  return MUTU_3_NOS.has(String(no));
}

export default function App() {
  const [activeMenu, setActiveMenu] = useState('2025');
  const [subTab, setSubTab] = useState('tabel');
  const [selectedKategori, setSelectedKategori] = useState('Semua');
  const [selectedTingkat, setSelectedTingkat] = useState('Semua');
  const [selectedTipe, setSelectedTipe] = useState('all');
  const [onlyMutu3, setOnlyMutu3] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const [activeClause, setActiveClause] = useState(null);
  const [copiedClause, setCopiedClause] = useState(false);

  const openClauseModal = (versi, kode) => {
    if (!kode) return;
    setActiveClause({ versi, kode });
    setCopiedClause(false);
  };

  const getClauseDetail = () => {
    if (!activeClause) return null;
    const book = masterData.pasal_sni?.[activeClause.versi] || {};
    return book[activeClause.kode] || null;
  };

  const copyClauseText = () => {
    const detail = getClauseDetail();
    if (!detail) return;
    const text = `${detail.judul}\n${detail.isi.join('\n')}`;
    navigator.clipboard.writeText(text);
    setCopiedClause(true);
    setTimeout(() => setCopiedClause(false), 1500);
  };

  const summaryStats = useMemo(() => {
    const vKey = activeMenu === '2021' ? 'v2021' : 'v2025';
    const categories = ['Persyaratan Umum', 'Persyaratan Teknis', 'Persyaratan Pengelolaan'];

    const isApplicableForTipe = (item) => {
      const vData = item[vKey];
      if (!vData || !vData.berlaku || vData.tingkat === '-') return false;
      if (activeMenu === '2025' && onlyMutu3 && !MUTU_3_NOS.has(item.no)) return false;
      if (selectedTipe === 'all') return true;
      const val = vData[selectedTipe];
      return val && val !== '-';
    };

    const byCat = {};
    let totalUtama = 0;
    let totalPenunjang = 0;

    categories.forEach((cat) => {
      const items = masterData.kriteria.filter(
        (i) => i.kategori === cat && isApplicableForTipe(i)
      );
      const utama = items.filter((i) => i[vKey].tingkat === 'Utama').length;
      const penunjang = items.filter((i) => i[vKey].tingkat === 'Penunjang').length;
      byCat[cat] = { utama, penunjang, total: utama + penunjang };
      totalUtama += utama;
      totalPenunjang += penunjang;
    });

    return {
      byCat,
      totalUtama,
      totalPenunjang,
      grandTotal: totalUtama + totalPenunjang,
    };
  }, [activeMenu, selectedTipe, onlyMutu3]);

  const filteredKriteria = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return masterData.kriteria.filter((item) => {
      if (activeMenu === '2021' && !item.v2021.berlaku) return false;
      if (activeMenu === '2025' && !item.v2025.berlaku) return false;

      if ((activeMenu === '2025' || activeMenu === 'compare') && onlyMutu3 && !MUTU_3_NOS.has(item.no)) {
        return false;
      }

      if (activeMenu !== 'compare' && selectedTipe !== 'all') {
        const d = activeMenu === '2021' ? item.v2021 : item.v2025;
        if (d[selectedTipe] === '-') return false;
      }

      const matchKat =
        selectedKategori === 'Semua' || item.kategori === selectedKategori;

      const t21 = item.v2021?.tingkat || '';
      const t25 = item.v2025?.tingkat || '';
      const matchTingkat =
        selectedTingkat === 'Semua' ||
        (activeMenu === '2021' && t21 === selectedTingkat) ||
        (activeMenu === '2025' && t25 === selectedTingkat) ||
        (activeMenu === 'compare' && (t21 === selectedTingkat || t25 === selectedTingkat));

      const text2021 = item.v2021.berlaku
        ? `${item.v2021.klausul} ${item.v2021.t1} ${item.v2021.norma}`
        : item.v2021.catatan;
      const text2025 = item.v2025.berlaku
        ? `${item.v2025.klausul} ${item.v2025.t1} ${item.v2025.norma}`
        : item.v2025.catatan;

      return (
        matchKat &&
        matchTingkat &&
        (item.nama.toLowerCase().includes(q) ||
          item.no.toLowerCase().includes(q) ||
          text2021.toLowerCase().includes(q) ||
          text2025.toLowerCase().includes(q))
      );
    });
  }, [activeMenu, selectedKategori, selectedTingkat, selectedTipe, onlyMutu3, searchQuery]);

  const getKategoriBadge = (kat) => {
    if (kat === 'Persyaratan Umum') return 'bg-sky-50 text-sky-700 border-sky-200';
    if (kat === 'Persyaratan Teknis') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (kat === 'Persyaratan Pengelolaan') return 'bg-amber-50 text-amber-800 border-amber-200';
    return 'bg-slate-100 text-slate-700 border-slate-200';
  };

  const getTingkatBadge = (tingkat) => {
    if (tingkat === 'Utama') return 'bg-rose-50 text-rose-700 border-rose-200 font-bold';
    if (tingkat === 'Penunjang') return 'bg-indigo-50 text-indigo-700 border-indigo-200 font-semibold';
    return 'bg-slate-100 text-slate-500 border-slate-200';
  };

  const menuItems = [
    {
      id: '2021',
      label: 'SNI 8152:2021',
      sub: 'Persyaratan dan Norma 2021',
      icon: Table2,
      group: 'Referensi Standar',
    },
    {
      id: '2025',
      label: 'SNI 8152:2025',
      sub: 'Revisi 2025 dan Skema Mutu 3',
      icon: ShieldCheck,
      group: 'Referensi Standar',
    },
    {
      id: 'compare',
      label: 'Perbandingan dan Skema',
      sub: `Komparasi ${masterData.kriteria.length} Kriteria`,
      icon: GitCompareArrows,
      group: 'Analisis Standar',
    },
    {
      id: 'about',
      label: 'Tentang',
      sub: 'Informasi Laman dan Penafian',
      icon: Info,
      group: 'Informasi',
    },
  ];

  const tipeLabels = {
    all: 'Semua Tipe',
    t1: 'Tipe I (>750)',
    t2: 'Tipe II (501–750)',
    t3: 'Tipe III (250–500)',
    t4: 'Tipe IV (<250)',
  };

  const clauseDetail = getClauseDetail();
  const isDataView = activeMenu === '2021' || activeMenu === '2025' || activeMenu === 'compare';

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-800 flex flex-col lg:flex-row font-sans antialiased">
      {/* Mobile Header */}
      <div className="no-print lg:hidden bg-[#0F2942] text-white px-4 py-3 flex items-center justify-between sticky top-0 z-30 shadow-xs">
        <div className="flex items-center gap-2 font-bold text-sm truncate">
          <ShieldCheck className="w-5 h-5 text-amber-400 shrink-0" />
          <span className="truncate">
            {activeMenu === 'about'
              ? 'Tentang Portal SNI Pasar Rakyat'
              : `SNI Pasar Rakyat (${activeMenu === 'compare' ? '2021 vs 2025' : activeMenu})`}
          </span>
        </div>
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="p-1.5 rounded-lg bg-white/10 active:bg-white/20 shrink-0"
          aria-label="Menu"
        >
          {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* OVERLAY MOBILE */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 bg-slate-900/50 z-20 lg:hidden"
        />
      )}

      {/* SIDEBAR KIRI */}
      <aside
        className={`no-print fixed lg:sticky top-0 left-0 z-30 h-screen bg-[#0F2942] text-white flex flex-col shrink-0 transition-all duration-200 ${
          sidebarCollapsed ? 'lg:w-16' : 'w-64'
        } ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        <div className="p-4 border-b border-white/10 flex items-start justify-between gap-2">
          {!sidebarCollapsed && (
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 bg-amber-400/15 border border-amber-400/30 px-2 py-0.5 rounded text-[10px] font-semibold text-amber-300 mb-1.5">
                Panduan Teknis Pasar Rakyat
              </div>
              <h1 className="text-base font-extrabold tracking-tight leading-snug">
                Referensi Standar SNI Pasar Rakyat
              </h1>
              <p className="text-[11px] text-slate-300 mt-0.5">
                SNI 8152:2021 dan SNI 8152:2025
              </p>
            </div>
          )}
          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            title={sidebarCollapsed ? 'Perluas Menu Samping' : 'Ciutkan Menu Samping'}
            className="hidden lg:flex p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 shrink-0 mx-auto"
          >
            {sidebarCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg bg-white/10 text-slate-200 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-4 overflow-y-auto">
          {['Referensi Standar', 'Analisis Standar', 'Informasi'].map((grp) => (
            <div key={grp} className="space-y-1">
              {!sidebarCollapsed && (
                <div className="px-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {grp}
                </div>
              )}
              {menuItems
                .filter((m) => m.group === grp)
                .map((item) => {
                  const Icon = item.icon;
                  const active = activeMenu === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setActiveMenu(item.id);
                        if (item.id === '2021') setOnlyMutu3(false);
                        setSidebarOpen(false);
                      }}
                      title={item.label}
                      className={`w-full text-left px-3 py-2.5 rounded-xl flex items-start gap-2.5 transition-all ${
                        active
                          ? 'bg-teal-600 text-white shadow-md'
                          : 'text-slate-300 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${active ? 'text-amber-300' : 'text-slate-400'}`} />
                      {!sidebarCollapsed && (
                        <div className="min-w-0">
                          <div className="text-xs font-bold leading-tight">{item.label}</div>
                          <div className={`text-[10px] mt-0.5 truncate ${active ? 'text-teal-100' : 'text-slate-400'}`}>
                            {item.sub}
                          </div>
                        </div>
                      )}
                    </button>
                  );
                })}
            </div>
          ))}

          {SHOW_GAP_ANALYSIS_LINK && (
            !sidebarCollapsed ? (
              <div className="pt-1">
                <div className="p-3.5 rounded-2xl bg-gradient-to-br from-teal-900/90 to-slate-900 border border-teal-500/30 space-y-2">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                    Sistem Evaluasi Mandiri
                  </div>
                  <p className="text-[11px] text-slate-200 leading-relaxed">
                    Lakukan <strong>Gap Analysis</strong> kesiapan pemenuhan kriteria SNI Pasar Rakyat.
                  </p>
                  <a
                    href={APP2_GAP_ANALYSIS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs transition-colors shadow-sm"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    Masuk Gap Analysis
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            ) : (
              <a
                href={APP2_GAP_ANALYSIS_URL}
                target="_blank"
                rel="noopener noreferrer"
                title="Masuk Gap Analysis"
                className="w-full flex items-center justify-center p-2.5 rounded-xl bg-amber-400 text-slate-950 font-bold"
              >
                <LogIn className="w-4 h-4" />
              </a>
            )
          )}
        </nav>

        {!sidebarCollapsed && (
          <div className="p-3 border-t border-white/10 text-[10px] text-slate-400 leading-relaxed">
            Tips: Klik lencana <strong>Klausul</strong> untuk membaca bunyi pasal asli SNI.
          </div>
        )}
      </aside>

      {/* AREA KONTEN KANAN */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Switcher Cepat Khusus Layar HP */}
        <div className="no-print flex md:hidden bg-slate-100 p-1.5 gap-1 border-b border-slate-200">
          {[
            { id: '2021', label: 'SNI 2021' },
            { id: '2025', label: 'SNI 2025' },
            { id: 'compare', label: '2021 vs 2025' },
            { id: 'about', label: 'Tentang' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                setActiveMenu(tab.id);
                if (tab.id === '2021') setOnlyMutu3(false);
              }}
              className={`flex-1 py-1.5 rounded-lg text-[11px] font-bold transition-colors ${
                activeMenu === tab.id
                  ? 'bg-[#0F2942] text-white shadow-2xs'
                  : 'text-slate-600 hover:bg-white/60'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <header className="bg-white border-b border-slate-200 px-3.5 sm:px-6 py-3">
          <div className="max-w-full mx-auto flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
            <div className="min-w-0">
              <h2 className="text-sm sm:text-lg font-extrabold text-slate-900 leading-snug flex items-center gap-2">
                {activeMenu === '2021' && 'SNI 8152:2021 — Pasar Rakyat (Kep. BSN No. 61/KEP/BSN/3/2021)'}
                {activeMenu === '2025' && 'SNI 8152:2025 — Pasar Rakyat (Kep. BSN No. 628/KEP/BSN/11/2025)'}
                {activeMenu === 'compare' && 'Perbandingan Persyaratan dan Norma Penilaian (2021 vs 2025)'}
                {activeMenu === 'about' && (
                  <>
                    <span>Tentang Laman Ini</span>
                    <Info className="w-4 h-4 text-teal-700 shrink-0" />
                  </>
                )}
              </h2>
            </div>

            {/* TOMBOL UNDUH DOKUMEN (Hanya tampil pada tampilan tabel standar) */}
            {isDataView && (
              <div className="no-print flex flex-wrap items-center gap-1.5 shrink-0">
                <button
                  onClick={() => window.print()}
                  title="Cetak atau Simpan sebagai PDF (A4 Landscape)"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 text-xs font-bold transition-colors"
                >
                  <Printer className="w-3.5 h-3.5" />
                  PDF
                </button>

                <button
                  onClick={() => exportToWord(activeMenu, filteredKriteria, masterData)}
                  title="Unduh Dokumen Microsoft Word (.docx)"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 text-xs font-bold transition-colors"
                >
                  <FileText className="w-3.5 h-3.5" />
                  Word
                </button>

                <button
                  onClick={() => exportToExcel(activeMenu, filteredKriteria, masterData)}
                  title="Unduh Spreadsheet Microsoft Excel (.xlsx)"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold transition-colors"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  Excel
                </button>

                {SHOW_GAP_ANALYSIS_LINK && (
                  <a
                    href={APP2_GAP_ANALYSIS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0F2942] hover:bg-teal-800 text-white text-xs font-bold transition-colors"
                  >
                    <LogIn className="w-3.5 h-3.5 text-amber-400" />
                    Gap Analysis
                  </a>
                )}
              </div>
            )}
          </div>
        </header>

        {/* Toolbar Pencarian dan Filter (Hanya tampil pada tampilan data standar) */}
        {isDataView && (
          <div className="no-print bg-white border-b border-slate-200 px-3.5 sm:px-6 py-2.5">
            <div className="max-w-full mx-auto space-y-2">
              <div className="flex flex-col md:flex-row gap-2">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Cari nomor, kriteria, klausul (5.3.2), atau norma..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-8 pr-8 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-teal-600 focus:bg-white"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {(activeMenu === '2021' || activeMenu === '2025') && (
                  <div className="flex gap-1 overflow-x-auto pb-0.5">
                    <button
                      onClick={() => setSubTab('tabel')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
                        subTab === 'tabel' ? 'bg-[#0F2942] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      Tabel Persyaratan
                    </button>
                    <button
                      onClick={() => setSubTab('sop')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
                        subTab === 'sop' ? 'bg-[#0F2942] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {activeMenu === '2021' ? '14 SOP (4 Lingkup)' : '13 SOP Wajib'}
                    </button>
                    <button
                      onClick={() => setSubTab('definisi')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
                        subTab === 'definisi' ? 'bg-[#0F2942] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      Istilah dan Definisi
                    </button>
                  </div>
                )}
              </div>

              {(activeMenu === 'compare' || subTab === 'tabel') && (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1">
                    {['Semua', 'Persyaratan Umum', 'Persyaratan Teknis', 'Persyaratan Pengelolaan'].map((kat) => (
                      <button
                        key={kat}
                        onClick={() => setSelectedKategori(kat)}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-semibold whitespace-nowrap ${
                          selectedKategori === kat
                            ? 'bg-teal-700 text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {kat === 'Semua' ? 'Semua' : kat.replace('Persyaratan ', '')}
                      </button>
                    ))}

                    {(activeMenu === '2025' || activeMenu === 'compare') && (
                      <button
                        onClick={() => setOnlyMutu3(!onlyMutu3)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold border transition-colors ${
                          onlyMutu3
                            ? 'bg-emerald-600 text-white border-emerald-700'
                            : 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                        }`}
                      >
                        <Award className="w-3 h-3" />
                        Khusus Syarat Mutu 3 (2025)
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {activeMenu !== 'compare' && (
                      <select
                        value={selectedTipe}
                        onChange={(e) => setSelectedTipe(e.target.value)}
                        className="px-2 py-1 rounded-md text-[11px] font-semibold border border-slate-200 bg-white text-slate-700"
                      >
                        {Object.entries(tipeLabels).map(([k, v]) => (
                          <option key={k} value={k}>
                            {v}
                          </option>
                        ))}
                      </select>
                    )}

                    <div className="flex items-center gap-1">
                      {['Semua', 'Utama', 'Penunjang'].map((t) => (
                        <button
                          key={t}
                          onClick={() => setSelectedTingkat(t)}
                          className={`px-2 py-1 rounded-md text-[11px] font-semibold ${
                            selectedTingkat === t
                              ? 'bg-slate-800 text-white'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ISI UTAMA */}
        <main className="flex-1 px-3.5 sm:px-6 py-4 max-w-full w-full mx-auto space-y-4">
          {/* HALAMAN TENTANG LAMAN INI */}
          {activeMenu === 'about' && (
            <div className="max-w-3xl mx-auto space-y-4 py-1">
              {/* Blok 1: Tujuan & Ruang Lingkup */}
              <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-3">
                <div className="flex items-center gap-2 text-[#0F2942]">
                  <ShieldCheck className="w-5 h-5 text-teal-600 shrink-0" />
                  <h3 className="text-base font-extrabold">Portal Referensi SNI Pasar Rakyat</h3>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  <strong>Portal Referensi SNI Pasar Rakyat</strong> adalah alat bantu baca dan pencarian cepat untuk mempermudah pengelola pasar maupun masyarakat dalam memahami ketentuan <strong>SNI 8152:2021</strong> dan <strong>SNI 8152:2025</strong>. Melalui laman ini, Anda dapat menelusuri daftar persyaratan, melihat perbedaan aturan antarversi, membaca bunyi pasal rujukan, hingga mengunduh rangkumannya sebagai bahan bacaan dan persiapan pengelolaan pasar.
                </p>
              </div>

              {/* Blok 2: Penafian (Disclaimer) */}
              <div className="bg-white border border-slate-200 border-l-4 border-l-amber-400 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
                <div className="flex items-center gap-2 text-slate-900">
                  <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0" />
                  <h3 className="text-base font-extrabold">Penafian</h3>
                </div>

                <ol className="list-decimal pl-5 space-y-3 text-xs sm:text-sm text-slate-700 leading-relaxed">
                  <li>
                    <strong>Inisiatif Pribadi:</strong> Laman ini dibuat secara mandiri sebagai alat bantu baca dan catatan kerja pribadi, <strong>bukan laman atau publikasi resmi</strong> dari instansi pemerintah mana pun.
                  </li>
                  <li>
                    <strong>Rujukan Dokumen Asli:</strong> Isi laman ini dirangkum dari naskah <strong>SNI 8152:2021</strong> dan <strong>SNI 8152:2025</strong>. Meskipun sudah disusun dan diperiksa ulang dengan teliti, kesalahan ketik tetap mungkin terjadi. <strong>Selalu pastikan kembali ke dokumen SNI asli terbitan Badan Standardisasi Nasional (BSN)</strong> sebelum digunakan untuk kebutuhan resmi.
                  </li>
                  <li>
                    <strong>Sifat Dokumen Unduhan:</strong> Hasil pencarian dan berkas rangkuman yang diunduh (PDF, Word, dan Excel) hanya berfungsi sebagai <strong>bahan bacaan dan alat bantu kerja</strong>, bukan bukti penilaian atau sertifikat resmi.
                  </li>
                  <li>
                    <strong>Penilaian Resmi:</strong> Pemeriksaan dan penilaian pemenuhan SNI Pasar Rakyat secara resmi hanya dilakukan oleh lembaga atau pihak berwenang sesuai ketentuan yang berlaku.
                  </li>
                </ol>
              </div>
            </div>
          )}

          {/* PANEL REKAPITULASI UTAMA DAN PENUNJANG */}
          {(activeMenu === '2021' || activeMenu === '2025') && subTab === 'tabel' && (
            <div className="bg-white border border-slate-200 rounded-xl p-3.5 sm:p-4 shadow-xs space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-1">
                <div className="flex items-center gap-1.5">
                  <PieChart className="w-4 h-4 text-teal-700 shrink-0" />
                  <h3 className="text-xs font-extrabold text-slate-900">
                    Komposisi Utama dan Penunjang ({activeMenu === '2021' ? 'SNI 8152:2021' : 'SNI 8152:2025'} — {tipeLabels[selectedTipe]}
                    {activeMenu === '2025' && onlyMutu3 ? ' • Mutu 3' : ''})
                  </h3>
                </div>
                <span className="text-[10px] text-slate-500">
                  *Di luar No. 1 (Klasifikasi pedagang)
                </span>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
                <div className="p-2.5 sm:p-3 rounded-xl bg-[#0F2942] text-white space-y-1">
                  <div className="text-[10px] font-semibold text-sky-200">Total Kriteria Mutu</div>
                  <div className="text-lg sm:text-xl font-extrabold">{summaryStats.grandTotal} <span className="text-[10px] font-normal text-slate-300">kriteria</span></div>
                  <div className="flex flex-wrap items-center gap-1 text-[10px]">
                    <span className="px-1.5 py-0.5 rounded bg-rose-500/25 text-rose-200 font-bold">
                      Utama: {summaryStats.totalUtama}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-indigo-500/25 text-indigo-200 font-bold">
                      Penunjang: {summaryStats.totalPenunjang}
                    </span>
                  </div>
                </div>

                {['Persyaratan Umum', 'Persyaratan Teknis', 'Persyaratan Pengelolaan'].map((cat) => {
                  const dataCat = summaryStats.byCat[cat] || { utama: 0, penunjang: 0, total: 0 };
                  return (
                    <div key={cat} className="p-2.5 sm:p-3 rounded-xl border border-slate-200 bg-slate-50/70 space-y-1">
                      <div className="text-[10px] font-bold text-slate-600 truncate">{cat}</div>
                      <div className="text-base sm:text-lg font-extrabold text-slate-900">
                        {dataCat.total} <span className="text-[10px] font-normal text-slate-500">kriteria</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1 text-[10px]">
                        <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 font-bold">
                          Utama: {dataCat.utama}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 font-bold">
                          Penunjang: {dataCat.penunjang}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {activeMenu === '2025' && (
                <div className="p-2.5 rounded-lg bg-emerald-50/80 border border-emerald-200 text-[11px] text-emerald-950 leading-relaxed">
                  <strong>Skema Tahapan Awal — Mutu 3 (Usulan 2025):</strong> Wajib memenuhi <strong>100% Utama Persyaratan Umum</strong>, <strong>100% Utama Persyaratan Pengelolaan</strong>, serta <strong>kriteria minimum Persyaratan Teknis</strong> (Zonasi, Kantor Pengelola, Toilet, Area Peribadatan, P3K, Pos Keamanan, Jalur Evakuasi dan Titik Kumpul, APAR, Air Bersih, Tempat Sampah Terpilah, TPS, Pencahayaan, Sirkulasi Udara, dan Drainase).
                </div>
              )}
            </div>
          )}

          {/* 1. DATA SNI 2021 / 2025 */}
          {(activeMenu === '2021' || activeMenu === '2025') && subTab === 'tabel' && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap justify-between gap-1 text-xs text-slate-500">
                <span>
                  Menampilkan <strong>{filteredKriteria.length}</strong> kriteria (
                  {activeMenu === '2021' ? 'SNI 8152:2021' : 'SNI 8152:2025'})
                </span>
                {activeMenu === '2021' && (
                  <span className="text-amber-700 font-medium text-[11px]">
                    *Tanda (*) = pasar existing
                  </span>
                )}
              </div>

              {/* TAMPILAN MOBILE */}
              <div className="print-hide-mobile md:hidden space-y-2.5">
                {filteredKriteria.map((item) => {
                  const d = activeMenu === '2021' ? item.v2021 : item.v2025;
                  const isMutu3 = activeMenu === '2025' && MUTU_3_NOS.has(item.no);
                  const cleanNorma = cleanNormaText(d.norma);
                  return (
                    <div key={item.no} className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-2xs space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1">
                          <span className="text-[11px] font-extrabold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                            #{item.no}
                          </span>
                          <span className={`text-[10px] px-1.5 py-0.5 rounded border ${getKategoriBadge(item.kategori)}`}>
                            {item.kategori.replace('Persyaratan ', '')}
                          </span>
                          {isMutu3 && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                              Mutu 3
                            </span>
                          )}
                        </div>
                        <span className={`text-[10px] px-2 py-0.5 rounded border shrink-0 ${getTingkatBadge(d.tingkat)}`}>
                          {d.tingkat}
                        </span>
                      </div>

                      <div>
                        <h4 className="font-bold text-slate-900 text-sm leading-snug">{item.nama}</h4>
                        {d.klausul && (
                          <button
                            onClick={() => openClauseModal(activeMenu, d.klausul)}
                            className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded bg-teal-50 text-teal-800 border border-teal-300 active:bg-teal-600 active:text-white"
                          >
                            <BookOpen className="w-3 h-3" />
                            Baca Klausul {d.klausul}
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-1.5 bg-slate-50 p-2.5 rounded-lg border border-slate-200/80 text-[11px]">
                        <div>
                          <span className="text-[10px] text-slate-400 block">Tipe I (&gt;750)</span>
                          <span className="font-semibold text-slate-800">{d.t1}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 block">Tipe II (501–750)</span>
                          <span className="font-semibold text-slate-800">{d.t2}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 block">Tipe III (250–500)</span>
                          <span className="font-semibold text-slate-800">{d.t3}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 block">Tipe IV (&lt;250)</span>
                          <span className="font-semibold text-slate-800">{d.t4}</span>
                        </div>
                      </div>

                      {cleanNorma && cleanNorma !== '-' && (
                        <div className="text-[11px] text-slate-600 leading-relaxed border-t border-slate-100 pt-2">
                          <span className="font-bold text-slate-700">Norma: </span>
                          {cleanNorma}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* TAMPILAN DESKTOP, LAPTOP, DAN CETAK PDF */}
              <div className="print-only-table hidden md:block bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
                <div className="print-reset-scroll overflow-x-auto">
                  <table className="w-full text-left border-collapse text-[11px]">
                    <thead>
                      <tr className="bg-[#0F2942] text-white">
                        <th className="p-2.5 w-10 text-center sticky left-0 z-10 bg-[#0F2942]">No</th>
                        <th className="p-2.5 min-w-[185px] max-w-[220px] sticky left-10 z-10 bg-[#0F2942] shadow-[2px_0_5px_-2px_rgba(0,0,0,0.3)]">
                          Kriteria dan Rujukan
                        </th>
                        <th className="p-2.5 min-w-[95px]">Tipe I (&gt;750)</th>
                        <th className="p-2.5 min-w-[95px]">Tipe II (501–750)</th>
                        <th className="p-2.5 min-w-[95px]">Tipe III (250–500)</th>
                        <th className="p-2.5 min-w-[95px]">Tipe IV (&lt;250)</th>
                        <th className="p-2.5 w-24">Kesesuaian</th>
                        <th className="p-2.5 min-w-[200px]">Norma Penilaian</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {filteredKriteria.map((item) => {
                        const d = activeMenu === '2021' ? item.v2021 : item.v2025;
                        const isMutu3 = activeMenu === '2025' && MUTU_3_NOS.has(item.no);
                        return (
                          <tr key={item.no} className="group hover:bg-slate-50">
                            <td className="p-2.5 font-bold text-slate-400 text-center align-top sticky left-0 z-10 bg-white group-hover:bg-slate-50">
                              {item.no}
                            </td>
                            <td className="p-2.5 align-top min-w-[185px] max-w-[220px] sticky left-10 z-10 bg-white group-hover:bg-slate-50 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.08)]">
                              <div className="flex flex-wrap items-center gap-1 mb-1">
                                <span className={`inline-block text-[9px] px-1.5 py-0.5 rounded border ${getKategoriBadge(item.kategori)}`}>
                                  {item.kategori.replace('Persyaratan ', '')}
                                </span>
                                {d.klausul && (
                                  <button
                                    onClick={() => openClauseModal(activeMenu, d.klausul)}
                                    title="Klik untuk melihat bunyi pasal SNI"
                                    className="inline-flex items-center gap-0.5 text-[9px] font-bold px-1.5 py-0.5 rounded bg-teal-50 text-teal-800 border border-teal-300 hover:bg-teal-600 hover:text-white transition-colors"
                                  >
                                    <BookOpen className="w-2.5 h-2.5" />
                                    {d.klausul}
                                  </button>
                                )}
                                {isMutu3 && (
                                  <span className="inline-flex items-center gap-0.5 text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                                    Mutu 3
                                  </span>
                                )}
                              </div>
                              <div className="font-bold text-slate-900 text-xs leading-snug">{item.nama}</div>
                            </td>
                            <td className="p-2.5 align-top font-medium text-slate-800">{d.t1}</td>
                            <td className="p-2.5 align-top font-medium text-slate-800">{d.t2}</td>
                            <td className="p-2.5 align-top font-medium text-slate-800">{d.t3}</td>
                            <td className="p-2.5 align-top font-medium text-slate-800">{d.t4}</td>
                            <td className="p-2.5 align-top">
                              <span className={`inline-block text-[10px] px-2 py-0.5 rounded border ${getTingkatBadge(d.tingkat)}`}>
                                {d.tingkat}
                              </span>
                            </td>
                            <td className="p-2.5 align-top text-slate-600 leading-relaxed">{cleanNormaText(d.norma)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* SUB-TAB SOP */}
          {(activeMenu === '2021' || activeMenu === '2025') && subTab === 'sop' && (
            <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900">
                  {activeMenu === '2021'
                    ? '14 Prosedur Kerja / SOP dalam 4 Ruang Lingkup (SNI 8152:2021)'
                    : '13 Prosedur Kerja / SOP Wajib Pengelola Pasar Rakyat (SNI 8152:2025)'}
                </h3>
                <button
                  onClick={() => openClauseModal(activeMenu, activeMenu === '2021' ? '4.3.2' : '5.3.2')}
                  className="no-print inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg bg-teal-50 text-teal-800 border border-teal-300 hover:bg-teal-600 hover:text-white"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  Lihat Bunyi Klausul {activeMenu === '2021' ? '4.3.2' : '5.3.2'}
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {(activeMenu === '2021' ? masterData.sop_2021 : masterData.sop_2025).map((sop, i) => (
                  <div key={i} className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 flex items-start gap-2.5">
                    <span className="w-6 h-6 rounded-lg bg-[#0F2942] text-white text-xs font-bold flex items-center justify-center shrink-0">
                      {i + 1}
                    </span>
                    <span className="text-xs sm:text-sm font-medium text-slate-800">{sop.replace(/^\d+\.\s*/, '')}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SUB-TAB DEFINISI */}
          {(activeMenu === '2021' || activeMenu === '2025') && subTab === 'definisi' && (
            <div className="space-y-2.5">
              <div className="print-hide-mobile md:hidden space-y-2">
                {masterData.definisi.map((def, i) => (
                  <div key={i} className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900 text-xs">{def.istilah}</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-teal-50 text-teal-800 shrink-0">
                        Klausul {activeMenu === '2021' ? def.k2021 : def.k2025}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{def.arti}</p>
                  </div>
                ))}
              </div>

              <div className="print-only-table hidden md:block bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#0F2942] text-white">
                      <th className="p-3 w-24">Klausul</th>
                      <th className="p-3 w-56">Istilah</th>
                      <th className="p-3">Definisi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {masterData.definisi.map((def, i) => (
                      <tr key={i} className="hover:bg-slate-50">
                        <td className="p-3 font-semibold text-teal-700 align-top">
                          {activeMenu === '2021' ? def.k2021 : def.k2025}
                        </td>
                        <td className="p-3 font-bold text-slate-900 align-top">{def.istilah}</td>
                        <td className="p-3 text-slate-600 align-top">{def.arti}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 2. PERBANDINGAN 2021 VS 2025 */}
          {activeMenu === 'compare' && (
            <div className="space-y-3">
              <div className="p-3 rounded-xl bg-emerald-50/90 border border-emerald-200 text-xs text-emerald-950 leading-relaxed flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <strong>Catatan Skema Mutu 3 (Khusus SNI 8152:2025):</strong> Mencakup <strong>31 kriteria minimum</strong> (100% Utama Persyaratan Umum, 100% Utama Persyaratan Pengelolaan, serta 14 kriteria inti Persyaratan Teknis). Lencana <strong>Mutu 3</strong> ditampilkan khusus pada baris <strong>2025</strong>.
                </div>
                <button
                  onClick={() => setOnlyMutu3(!onlyMutu3)}
                  className={`no-print shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                    onlyMutu3
                      ? 'bg-emerald-700 text-white border-emerald-800'
                      : 'bg-white text-emerald-800 border-emerald-300 hover:bg-emerald-100'
                  }`}
                >
                  <Award className="w-3.5 h-3.5" />
                  {onlyMutu3 ? 'Tampilkan Semua (62)' : 'Filter 31 Syarat Mutu 3'}
                </button>
              </div>

              <div className="text-xs text-slate-500">
                Menampilkan <strong>{filteredKriteria.length}</strong> dari <strong>{masterData.kriteria.length}</strong> kriteria perbandingan SNI 8152:2021 dan SNI 8152:2025
                {onlyMutu3 ? ' (Khusus Syarat Mutu 3 pada SNI 8152:2025)' : ''}
              </div>

              {/* TAMPILAN MOBILE PERBANDINGAN */}
              <div className="print-hide-mobile md:hidden space-y-3">
                {filteredKriteria.map((item) => {
                  const isMutu3 = MUTU_3_NOS.has(item.no);
                  return (
                    <div key={item.no} className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-2xs space-y-2.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-extrabold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                          #{item.no}
                        </span>
                        <span className={`text-[10px] px-1.5 py-0.5 rounded border ${getKategoriBadge(item.kategori)}`}>
                          {item.kategori.replace('Persyaratan ', '')}
                        </span>
                      </div>
                      <h4 className="font-bold text-slate-900 text-sm leading-snug">{item.nama}</h4>

                      {/* Blok 2021 */}
                      <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5 text-[11px]">
                        <div className="flex items-center justify-between">
                          <span className="font-extrabold text-slate-700">SNI 8152:2021</span>
                          {item.v2021.berlaku && (
                            <div className="flex items-center gap-1">
                              {item.v2021.klausul && (
                                <button
                                  onClick={() => openClauseModal('2021', item.v2021.klausul)}
                                  className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-200 text-slate-800"
                                >
                                  Klausul {item.v2021.klausul}
                                </button>
                              )}
                              <span className={`text-[10px] px-1.5 py-0.5 rounded border ${getTingkatBadge(item.v2021.tingkat)}`}>
                                {item.v2021.tingkat}
                              </span>
                            </div>
                          )}
                        </div>
                        {item.v2021.berlaku ? (
                          <>
                            <div className="grid grid-cols-2 gap-1 text-[10px] text-slate-700">
                              <div><strong>I:</strong> {item.v2021.t1}</div>
                              <div><strong>II:</strong> {item.v2021.t2}</div>
                              <div><strong>III:</strong> {item.v2021.t3}</div>
                              <div><strong>IV:</strong> {item.v2021.t4}</div>
                            </div>
                            <p className="text-slate-600 leading-relaxed">{cleanNormaText(item.v2021.norma)}</p>
                          </>
                        ) : (
                          <p className="italic text-slate-500">{item.v2021.catatan}</p>
                        )}
                      </div>

                      {/* Blok 2025 */}
                      <div className="p-2.5 rounded-lg bg-teal-50/50 border border-teal-200 space-y-1.5 text-[11px]">
                        <div className="flex flex-wrap items-center justify-between gap-1">
                          <div className="flex items-center gap-1.5">
                            <span className="font-extrabold text-teal-900">SNI 8152:2025</span>
                            {isMutu3 && (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-300">
                                Mutu 3
                              </span>
                            )}
                          </div>
                          {item.v2025.berlaku && (
                            <div className="flex items-center gap-1">
                              {item.v2025.klausul && (
                                <button
                                  onClick={() => openClauseModal('2025', item.v2025.klausul)}
                                  className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-teal-100 text-teal-900"
                                >
                                  Klausul {item.v2025.klausul}
                                </button>
                              )}
                              <span className={`text-[10px] px-1.5 py-0.5 rounded border ${getTingkatBadge(item.v2025.tingkat)}`}>
                                {item.v2025.tingkat}
                              </span>
                            </div>
                          )}
                        </div>
                        {item.v2025.berlaku ? (
                          <>
                            <div className="grid grid-cols-2 gap-1 text-[10px] text-slate-800">
                              <div><strong>I:</strong> {item.v2025.t1}</div>
                              <div><strong>II:</strong> {item.v2025.t2}</div>
                              <div><strong>III:</strong> {item.v2025.t3}</div>
                              <div><strong>IV:</strong> {item.v2025.t4}</div>
                            </div>
                            <p className="text-slate-700 leading-relaxed">{cleanNormaText(item.v2025.norma)}</p>
                          </>
                        ) : (
                          <p className="italic text-rose-700">{item.v2025.catatan}</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* TAMPILAN DESKTOP, LAPTOP, DAN CETAK PDF PERBANDINGAN */}
              <div className="print-only-table hidden md:block bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
                <div className="print-reset-scroll overflow-x-auto">
                  <table className="w-full text-left border-collapse text-[11px]">
                    <thead>
                      <tr className="bg-[#0F2942] text-white">
                        <th className="p-2.5 w-10 text-center sticky left-0 z-10 bg-[#0F2942]">No</th>
                        <th className="p-2.5 min-w-[175px] max-w-[210px] sticky left-10 z-10 bg-[#0F2942] shadow-[2px_0_5px_-2px_rgba(0,0,0,0.3)]">
                          Kriteria
                        </th>
                        <th className="p-2.5 w-14 text-center">Versi</th>
                        <th className="p-2.5 min-w-[95px]">Tipe I</th>
                        <th className="p-2.5 min-w-[95px]">Tipe II</th>
                        <th className="p-2.5 min-w-[95px]">Tipe III</th>
                        <th className="p-2.5 min-w-[95px]">Tipe IV</th>
                        <th className="p-2.5 w-24">Kesesuaian</th>
                        <th className="p-2.5 min-w-[200px]">Norma Penilaian dan Rujukan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-300">
                      {filteredKriteria.map((item) => {
                        const isMutu3 = MUTU_3_NOS.has(item.no);
                        return (
                          <React.Fragment key={item.no}>
                            <tr className="bg-slate-50/60">
                              <td rowSpan="2" className="p-2.5 font-bold text-slate-500 text-center align-top border-r border-slate-200 sticky left-0 z-10 bg-slate-50">
                                {item.no}
                              </td>
                              <td rowSpan="2" className="p-2.5 align-top border-r border-slate-200 min-w-[175px] max-w-[210px] sticky left-10 z-10 bg-slate-50 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.08)]">
                                <span className={`inline-block text-[9px] px-1.5 py-0.5 rounded border mb-1 ${getKategoriBadge(item.kategori)}`}>
                                  {item.kategori.replace('Persyaratan ', '')}
                                </span>
                                <div className="font-bold text-slate-900 text-xs leading-snug">{item.nama}</div>
                              </td>
                              <td className="p-2 text-center font-bold bg-slate-200/70 text-slate-700">2021</td>
                              {item.v2021.berlaku ? (
                                <>
                                  <td className="p-2 align-top">{item.v2021.t1}</td>
                                  <td className="p-2 align-top">{item.v2021.t2}</td>
                                  <td className="p-2 align-top">{item.v2021.t3}</td>
                                  <td className="p-2 align-top">{item.v2021.t4}</td>
                                  <td className="p-2 align-top">
                                    <span className={`inline-block text-[9px] px-1.5 py-0.5 rounded border ${getTingkatBadge(item.v2021.tingkat)}`}>
                                      {item.v2021.tingkat}
                                    </span>
                                  </td>
                                  <td className="p-2 align-top text-slate-600">
                                    {item.v2021.klausul && (
                                      <button
                                        onClick={() => openClauseModal('2021', item.v2021.klausul)}
                                        className="inline-flex items-center gap-0.5 text-[9px] font-bold px-1.5 py-0.5 rounded bg-slate-200 text-slate-800 hover:bg-slate-700 hover:text-white mr-1 mb-0.5"
                                      >
                                        {item.v2021.klausul}
                                      </button>
                                    )}
                                    <span>{cleanNormaText(item.v2021.norma)}</span>
                                  </td>
                                </>
                              ) : (
                                <td colSpan="6" className="p-2 italic text-slate-500 bg-slate-100/70">
                                  {item.v2021.catatan}
                                </td>
                              )}
                            </tr>

                            <tr className="bg-white">
                              <td className="p-2 text-center font-bold bg-teal-100/80 text-teal-900">2025</td>
                              {item.v2025.berlaku ? (
                                <>
                                  <td className="p-2 align-top font-medium text-slate-900">{item.v2025.t1}</td>
                                  <td className="p-2 align-top font-medium text-slate-900">{item.v2025.t2}</td>
                                  <td className="p-2 align-top font-medium text-slate-900">{item.v2025.t3}</td>
                                  <td className="p-2 align-top font-medium text-slate-900">{item.v2025.t4}</td>
                                  <td className="p-2 align-top">
                                    <div className="flex flex-col items-start gap-1">
                                      <span className={`inline-block text-[9px] px-1.5 py-0.5 rounded border ${getTingkatBadge(item.v2025.tingkat)}`}>
                                        {item.v2025.tingkat}
                                      </span>
                                      {isMutu3 && (
                                        <span className="inline-block text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                                          Mutu 3
                                        </span>
                                      )}
                                    </div>
                                  </td>
                                  <td className="p-2 align-top text-slate-700">
                                    {item.v2025.klausul && (
                                      <button
                                        onClick={() => openClauseModal('2025', item.v2025.klausul)}
                                        className="inline-flex items-center gap-0.5 text-[9px] font-bold px-1.5 py-0.5 rounded bg-teal-50 text-teal-800 border border-teal-300 hover:bg-teal-600 hover:text-white mr-1 mb-0.5"
                                      >
                                        {item.v2025.klausul}
                                      </button>
                                    )}
                                    <span>{cleanNormaText(item.v2025.norma)}</span>
                                  </td>
                                </>
                              ) : (
                                <td colSpan="6" className="p-2 italic text-rose-700 bg-rose-50/40">
                                  {item.v2025.catatan}
                                </td>
                              )}
                            </tr>
                          </React.Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </main>

        <footer className="px-4 sm:px-6 py-4 text-center text-[11px] text-slate-400 border-t border-slate-200/70 space-y-1">
          <p className="max-w-3xl mx-auto leading-relaxed">
            Referensi SNI 8152:2021 dan SNI 8152:2025 — Disusun untuk keperluan referensi kerja pribadi (bukan publikasi resmi instansi). Acuan resmi tetap merujuk pada naskah standar yang ditetapkan oleh Badan Standardisasi Nasional (BSN).
          </p>
          <p className="no-print text-[10px] text-slate-400/90">
            created by{' '}
            <a
              href="https://instagram.com/donnyadityawarman"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-slate-600 hover:underline transition-colors"
            >
              DA
            </a>{' '}
            @2026
          </p>
        </footer>
      </div>

      {/* DRAWER RUJUKAN KLAUSUL SNI */}
      {activeClause && (
        <div
          onClick={() => setActiveClause(null)}
          className="no-print fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-2xs flex justify-end"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-white h-full shadow-2xl flex flex-col justify-between overflow-y-auto"
          >
            <div className="p-5 sm:p-6 space-y-4">
              <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-4">
                <div>
                  <span className="inline-block text-xs font-bold px-2.5 py-0.5 rounded bg-teal-100 text-teal-900 mb-1.5">
                    Rujukan SNI 8152:{activeClause.versi} • Klausul {activeClause.kode}
                  </span>
                  <h3 className="text-base sm:text-lg font-extrabold text-slate-900">
                    {clauseDetail ? clauseDetail.judul : `Klausul ${activeClause.kode}`}
                  </h3>
                </div>
                <button
                  onClick={() => setActiveClause(null)}
                  className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {clauseDetail ? (
                <div className="space-y-3">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Bunyi Ketentuan Standar:
                  </div>
                  <div className="space-y-2.5 bg-slate-50 border border-slate-200 rounded-xl p-4 text-sm text-slate-800 leading-relaxed">
                    {clauseDetail.isi.map((baris, idx) => (
                      <p key={idx}>{baris}</p>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-sm text-slate-500">
                  Rincian teks klausul {activeClause.kode} merujuk langsung pada dokumen SNI 8152:{activeClause.versi}.
                </p>
              )}
            </div>

            <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
              <button
                onClick={copyClauseText}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold"
              >
                {copiedClause ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copiedClause ? 'Tersalin ke Clipboard' : 'Salin Bunyi Klausul'}
              </button>
              <button
                onClick={() => setActiveClause(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}