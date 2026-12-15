import { useEffect, useState } from 'react';
import { X } from 'lucide-react';

const SEGMENT_OPTIONS = [
  'Bekas / Ex-Enterprise',
  'Baru / Lokal Tier-2',
  'Baru / Komersial Tier-1',
];

function suggestNextId(existingIds) {
  let num = existingIds.length + 1;
  while (existingIds.includes(`L${String(num).padStart(2, '0')}`)) {
    num += 1;
  }
  return `L${String(num).padStart(2, '0')}`;
}

export default function LaptopFormModal({
  isOpen,
  editingLaptop,
  existingIds,
  criteria,
  onClose,
  onSubmit,
}) {
  const [id, setId] = useState('');
  const [nama, setNama] = useState('');
  const [segmen, setSegmen] = useState(SEGMENT_OPTIONS[0]);
  const [spesifikasiRingkas, setSpesifikasiRingkas] = useState('');
  const [nilai, setNilai] = useState({});
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (editingLaptop) {
      setId(editingLaptop.id);
      setNama(editingLaptop.nama);
      setSegmen(editingLaptop.segmen);
      setSpesifikasiRingkas(editingLaptop.spesifikasiRingkas || '');
      const nextNilai = {};
      for (const c of criteria) {
        nextNilai[c.id] = String(editingLaptop.nilai?.[c.id] ?? '');
      }
      setNilai(nextNilai);
    } else {
      setId(suggestNextId(existingIds));
      setNama('');
      setSegmen(SEGMENT_OPTIONS[2]);
      setSpesifikasiRingkas('');
      setNilai({
        C1: '7500000',
        C2: '15000',
        C3: '16',
        C4: '512',
        C5: '12',
        C6: '3',
      });
    }
  }, [isOpen, editingLaptop, existingIds, criteria]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleanId = id.trim();
    const cleanNama = nama.trim();
    const cleanSpec = spesifikasiRingkas.trim();

    if (!cleanId || !cleanNama) {
      setError('ID dan Nama Laptop wajib diisi.');
      return;
    }

    const isDuplicateId =
      existingIds.includes(cleanId) &&
      (!editingLaptop || editingLaptop.id !== cleanId);
    if (isDuplicateId) {
      setError(`ID "${cleanId}" sudah digunakan oleh alternatif lain.`);
      return;
    }

    const parsedNilai = {};
    for (const c of criteria) {
      const num = Number(nilai[c.id]);
      if (!Number.isFinite(num) || num <= 0) {
        setError(`Nilai ${c.id} (${c.nama}) harus berupa angka positif (> 0).`);
        return;
      }
      if (c.id === 'C6' && (num < 1 || num > 4)) {
        setError('Nilai C6 (Indeks Rancang Bangun) harus antara 1 sampai 4.');
        return;
      }
      parsedNilai[c.id] = num;
    }

    onSubmit({
      id: cleanId,
      nama: cleanNama,
      segmen,
      spesifikasiRingkas: cleanSpec || '-',
      nilai: parsedNilai,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1C1B]/45 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="laptop-modal-title"
    >
      <div className="bg-white rounded-3xl border border-stone-200 shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-stone-200/80 flex items-center justify-between">
          <h3 id="laptop-modal-title" className="text-base sm:text-lg font-bold text-[#1C1C1B]">
            {editingLaptop ? `Edit Alternatif (${editingLaptop.id})` : 'Tambah Alternatif Laptop Baru'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="p-1.5 rounded-full text-stone-400 hover:text-[#1C1C1B] hover:bg-stone-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-4">
          {error && (
            <div className="rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs sm:text-sm font-medium text-rose-800">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                ID Unit *
              </label>
              <input
                type="text"
                value={id}
                onChange={(e) => setId(e.target.value)}
                placeholder="L10"
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#6E7259]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Segmen Pasar *
              </label>
              <select
                value={segmen}
                onChange={(e) => setSegmen(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#6E7259]"
              >
                {SEGMENT_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Nama Model Laptop *
            </label>
            <input
              type="text"
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder="Contoh: ASUS Zenbook 14 OLED (Core Ultra 5)"
              className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#6E7259]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Spesifikasi Ringkas
            </label>
            <input
              type="text"
              value={spesifikasiRingkas}
              onChange={(e) => setSpesifikasiRingkas(e.target.value)}
              placeholder="Contoh: Core Ultra 5 125H, 16GB LPDDR5X, 512GB NVMe, Garansi Resmi 24 Bln"
              className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#6E7259]"
            />
          </div>

          <div className="pt-2 border-t border-stone-200/80">
            <h4 className="text-xs font-bold uppercase tracking-wider text-stone-500 mb-3">
              Nilai Kriteria Evaluasi (C1 – C6)
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {criteria.map((c) => (
                <div key={c.id}>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    {c.id} — {c.nama}{' '}
                    <span className="text-stone-400 font-normal">({c.satuan})</span>
                  </label>
                  {c.skalaKeterangan ? (
                    <select
                      value={nilai[c.id] ?? '1'}
                      onChange={(e) =>
                        setNilai((prev) => ({ ...prev, [c.id]: e.target.value }))
                      }
                      className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#6E7259]"
                    >
                      {Object.entries(c.skalaKeterangan)
                        .sort((a, b) => Number(b[0]) - Number(a[0]))
                        .map(([score, desc]) => (
                          <option key={score} value={score}>
                            {score} — {desc}
                          </option>
                        ))}
                    </select>
                  ) : (
                    <input
                      type="number"
                      min="1"
                      step="any"
                      value={nilai[c.id] ?? ''}
                      onChange={(e) =>
                        setNilai((prev) => ({ ...prev, [c.id]: e.target.value }))
                      }
                      className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#6E7259]"
                    />
                  )}
                  {c.id === 'C5' && (
                    <p className="text-[11px] text-stone-500 mt-1">
                      Asumsi garansi toko eks-enterprise = 1 bulan.
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-stone-200/80 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full text-sm font-semibold text-stone-700 bg-[#F5F5F2] border border-stone-200 hover:bg-stone-200/70 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-full text-sm font-semibold text-white bg-[#1C1C1B] hover:bg-stone-800 shadow-xs cursor-pointer"
            >
              {editingLaptop ? 'Simpan Perubahan' : 'Tambahkan Laptop'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
