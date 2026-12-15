import { useMemo, useRef, useState } from 'react';
import {
  Edit3,
  FileSpreadsheet,
  Loader2,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  downloadExcelTemplate,
  parseLaptopsFromExcel,
} from '../../utils/excel.js';
import {
  formatCriterionValue,
  getSegmentBadgeClasses,
} from '../../utils/formatters.js';
import LaptopFormModal from './LaptopFormModal.jsx';

export default function TabAlternatives({
  laptops,
  criteria,
  isModifiedFromDefault,
  onAddLaptop,
  onUpdateLaptop,
  onDeleteLaptop,
  onImportLaptops,
  onResetLaptops,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [segmentFilter, setSegmentFilter] = useState('Semua');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingLaptop, setEditingLaptop] = useState(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [isExportingTemplate, setIsExportingTemplate] = useState(false);
  const [isImportingExcel, setIsImportingExcel] = useState(false);
  const excelInputRef = useRef(null);

  const segments = useMemo(() => {
    const unique = new Set(laptops.map((item) => item.segmen));
    return Array.from(unique);
  }, [laptops]);

  const filteredLaptops = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return laptops.filter((item) => {
      const matchesSegment =
        segmentFilter === 'Semua' || item.segmen === segmentFilter;
      if (!matchesSegment) return false;
      if (!q) return true;
      return (
        item.id.toLowerCase().includes(q) ||
        item.nama.toLowerCase().includes(q) ||
        item.segmen.toLowerCase().includes(q) ||
        (item.spesifikasiRingkas || '').toLowerCase().includes(q)
      );
    });
  }, [laptops, searchQuery, segmentFilter]);

  const showNotice = (type, message) => {
    setFeedback({ type, message });
    setTimeout(() => {
      setFeedback((prev) => (prev?.message === message ? null : prev));
    }, 5000);
  };

  const handleOpenAdd = () => {
    setEditingLaptop(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (laptop) => {
    setEditingLaptop(laptop);
    setModalOpen(true);
  };

  const handleModalSubmit = (payload) => {
    if (editingLaptop) {
      onUpdateLaptop(editingLaptop.id, payload);
      showNotice('success', `Data laptop "${payload.nama}" berhasil diperbarui.`);
    } else {
      onAddLaptop(payload);
      showNotice('success', `Laptop baru "${payload.nama}" berhasil ditambahkan.`);
    }
    setModalOpen(false);
    setEditingLaptop(null);
  };

  const handleDownloadExcelTemplate = async () => {
    if (isExportingTemplate) return;
    setIsExportingTemplate(true);
    try {
      await downloadExcelTemplate(criteria);
      showNotice(
        'success',
        'Template Excel (template-alternatif-spk.xlsx) berhasil diunduh beserta panduan dan dropdown validasi.'
      );
    } catch {
      showNotice(
        'error',
        'Gagal membuat file template Excel. Silakan muat ulang halaman dan coba lagi.'
      );
    } finally {
      setIsExportingTemplate(false);
    }
  };

  const handleImportExcel = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setIsImportingExcel(true);
    try {
      const result = await parseLaptopsFromExcel(file, criteria);
      if (!result.valid) {
        showNotice('error', result.error);
        return;
      }
      onImportLaptops(result.laptops);
      setSegmentFilter('Semua');
      setSearchQuery('');
      showNotice(
        'success',
        `Berhasil mengimpor ${result.laptops.length} data alternatif laptop dari file Excel.`
      );
    } catch {
      showNotice(
        'error',
        'Terjadi kesalahan saat membaca file Excel (.xlsx). Pastikan format file sesuai template.'
      );
    } finally {
      setIsImportingExcel(false);
    }
  };

  const handleConfirmReset = () => {
    onResetLaptops();
    setConfirmReset(false);
    setSegmentFilter('Semua');
    setSearchQuery('');
    showNotice('success', 'Dataset berhasil dikembalikan ke data default.');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Header & Action Bar */}
      <section className="bg-white rounded-3xl border border-stone-200/70 p-6 md:p-8 shadow-[0_2px_20px_rgba(28,28,27,0.03)] space-y-5">
        <div className="space-y-4">
          <div className="w-full">
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#1C1C1B]">
              Kelola Data Alternatif Laptop ({laptops.length} Unit)
            </h2>
            <p className="text-sm text-stone-500 mt-1 max-w-2xl">
              Perubahan data tersimpan otomatis di browser (<code>localStorage</code>) dan langsung memperbarui perhitungan TOPSIS di seluruh tab. Mendukung input manual maupun bulk import Excel (<code>.xlsx</code>).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleOpenAdd}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold bg-[#1C1C1B] text-white hover:bg-stone-800 transition-colors shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Alternatif</span>
            </button>

            <button
              type="button"
              disabled={isExportingTemplate}
              onClick={handleDownloadExcelTemplate}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold bg-[#6E7259]/12 text-[#4A4E3A] border border-[#6E7259]/30 hover:bg-[#6E7259]/20 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {isExportingTemplate ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <FileSpreadsheet className="w-4 h-4" />
              )}
              <span>Template Excel</span>
            </button>

            <input
              ref={excelInputRef}
              type="file"
              accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              onChange={handleImportExcel}
              className="hidden"
            />
            <button
              type="button"
              disabled={isImportingExcel}
              onClick={() => excelInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold bg-[#6E7259]/12 text-[#4A4E3A] border border-[#6E7259]/30 hover:bg-[#6E7259]/20 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {isImportingExcel ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Upload className="w-4 h-4" />
              )}
              <span>Import Excel</span>
            </button>

            {isModifiedFromDefault && !confirmReset && (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reset Data Default</span>
              </button>
            )}
          </div>
        </div>

        <div className="rounded-2xl bg-[#FAF9F6] border border-stone-200/70 p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#1C1C1B]">
            <FileSpreadsheet className="w-4 h-4 text-[#4A4E3A] shrink-0" />
            <span>Alur Cepat Bulk Import Excel (.xlsx)</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            <div className="bg-white border border-stone-200/60 rounded-xl px-3.5 py-2.5 flex items-start gap-2.5">
              <span className="w-5 h-5 rounded-full bg-[#1C1C1B] text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                1
              </span>
              <div className="text-xs leading-relaxed">
                <div className="font-semibold text-[#1C1C1B]">Unduh Template</div>
                <div className="text-stone-500">File .xlsx berisi 3 contoh &amp; validasi</div>
              </div>
            </div>
            <div className="bg-white border border-stone-200/60 rounded-xl px-3.5 py-2.5 flex items-start gap-2.5">
              <span className="w-5 h-5 rounded-full bg-[#1C1C1B] text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                2
              </span>
              <div className="text-xs leading-relaxed">
                <div className="font-semibold text-[#1C1C1B]">Isi di Excel</div>
                <div className="text-stone-500">Gunakan dropdown Segmen &amp; skala C6</div>
              </div>
            </div>
            <div className="bg-white border border-stone-200/60 rounded-xl px-3.5 py-2.5 flex items-start gap-2.5">
              <span className="w-5 h-5 rounded-full bg-[#1C1C1B] text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                3
              </span>
              <div className="text-xs leading-relaxed">
                <div className="font-semibold text-[#1C1C1B]">Upload .xlsx</div>
                <div className="text-stone-500">Otomatis tervalidasi &amp; update TOPSIS</div>
              </div>
            </div>
          </div>
        </div>

        {confirmReset && (
          <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <span className="text-xs sm:text-sm font-medium text-amber-900">
              Kembalikan seluruh daftar laptop ke data default? Perubahan lokal saat ini akan diganti.
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-white text-stone-700 border border-stone-300 hover:bg-stone-50 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmReset}
                className="px-4 py-1.5 rounded-full text-xs font-semibold bg-amber-700 text-white hover:bg-amber-800 cursor-pointer"
              >
                Ya, Reset Data Default
              </button>
            </div>
          </div>
        )}

        {feedback && (
          <div
            className={`rounded-2xl px-4 py-3 text-xs sm:text-sm font-medium border ${
              feedback.type === 'success'
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-rose-50 text-rose-800 border-rose-200'
            }`}
          >
            {feedback.message}
          </div>
        )}

        {/* Search & Segment Filter */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-stone-100">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari ID, nama model, atau spesifikasi laptop..."
              className="w-full rounded-full border border-stone-200 bg-[#F5F5F2]/70 pl-10 pr-4 py-2 text-sm text-[#1C1C1B] placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#6E7259]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSegmentFilter('Semua')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border cursor-pointer transition-colors ${
                segmentFilter === 'Semua'
                  ? 'bg-[#1C1C1B] text-white border-[#1C1C1B]'
                  : 'bg-[#F5F5F2] text-stone-700 border-stone-200 hover:bg-stone-200/70'
              }`}
            >
              Semua ({laptops.length})
            </button>
            {segments.map((seg) => (
              <button
                key={seg}
                type="button"
                onClick={() => setSegmentFilter(seg)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border cursor-pointer transition-colors ${
                  segmentFilter === seg
                    ? 'bg-[#1C1C1B] text-white border-[#1C1C1B]'
                    : 'bg-[#F5F5F2] text-stone-700 border-stone-200 hover:bg-stone-200/70'
                }`}
              >
                {seg}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Alternatives Table with Sticky Header */}
      <section className="bg-white rounded-3xl border border-stone-200/70 shadow-[0_2px_20px_rgba(28,28,27,0.03)] overflow-hidden">
        <div className="max-h-[65vh] overflow-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="sticky top-0 z-10 bg-[#F5F5F2] border-b border-stone-200 text-[11px] font-semibold text-stone-600 uppercase tracking-wider">
              <tr>
                <th className="py-3 px-3">ID</th>
                <th className="py-3 px-3 min-w-[180px] max-w-[235px]">Nama &amp; Spesifikasi</th>
                <th className="py-3 px-2.5 whitespace-nowrap">Segmen</th>
                {criteria.map((c) => (
                  <th key={c.id} className="py-3 px-2 text-right whitespace-nowrap">
                    <div>
                      {c.id} ({c.singkatan})
                    </div>
                    <div className="text-[10px] font-normal normal-case text-stone-400">
                      {c.satuan}
                    </div>
                  </th>
                ))}
                <th className="py-3 px-3 text-center whitespace-nowrap">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200/70">
              {filteredLaptops.map((item) => {
                const canDelete = laptops.length > 2;
                return (
                  <tr key={item.id} className="hover:bg-[#FAF9F6] transition-colors">
                    <td className="py-3 px-3 font-mono text-[11px] font-bold text-stone-600 whitespace-nowrap">
                      {item.id}
                    </td>
                    <td className="py-3 px-3 max-w-[235px]">
                      <div title={item.nama} className="font-semibold text-[#1C1C1B] truncate">
                        {item.nama}
                      </div>
                      <div title={item.spesifikasiRingkas} className="text-[11px] text-stone-500 mt-0.5 truncate">
                        {item.spesifikasiRingkas}
                      </div>
                    </td>
                    <td className="py-3 px-2.5 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border ${getSegmentBadgeClasses(
                          item.segmen
                        )}`}
                      >
                        {item.segmen}
                      </span>
                    </td>
                    {criteria.map((c) => (
                      <td
                        key={`${item.id}-${c.id}`}
                        className="py-3 px-2 text-right text-stone-700 tabular-nums whitespace-nowrap"
                      >
                        {formatCriterionValue(c, item.nilai[c.id])}
                      </td>
                    ))}
                    <td className="py-3 px-3">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(item)}
                          title={`Edit ${item.nama}`}
                          className="p-1.5 rounded-full text-stone-600 hover:text-[#1C1C1B] hover:bg-stone-100 transition-colors cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          disabled={!canDelete}
                          onClick={() => {
                            onDeleteLaptop(item.id);
                            showNotice(
                              'success',
                              `Laptop "${item.nama}" dihapus dari daftar alternatif.`
                            );
                          }}
                          title={
                            canDelete
                              ? `Hapus ${item.nama}`
                              : 'Minimal 2 alternatif harus dipertahankan'
                          }
                          className={`p-1.5 rounded-full transition-colors ${
                            canDelete
                              ? 'text-stone-600 hover:text-rose-700 hover:bg-rose-50 cursor-pointer'
                              : 'text-stone-300 cursor-not-allowed'
                          }`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filteredLaptops.length === 0 && (
                <tr>
                  <td
                    colSpan={criteria.length + 4}
                    className="py-10 text-center text-sm text-stone-500"
                  >
                    Tidak ada laptop yang sesuai dengan kata kunci pencarian.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <LaptopFormModal
        isOpen={modalOpen}
        editingLaptop={editingLaptop}
        existingIds={laptops.map((item) => item.id)}
        criteria={criteria}
        onClose={() => {
          setModalOpen(false);
          setEditingLaptop(null);
        }}
        onSubmit={handleModalSubmit}
      />
    </div>
  );
}
