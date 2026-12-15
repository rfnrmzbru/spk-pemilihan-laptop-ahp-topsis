import { useEffect, useMemo, useState } from 'react';
import criteriaData from './data/criteria.json';
import defaultLaptopsData from './data/laptops.json';
import templatesData from './data/templates.json';
import {
  buildPairwiseMatrix,
  calculateAHPFromMatrix,
  updateMatrixPair,
} from './engine/ahp.js';
import { calculateTOPSIS } from './engine/topsis.js';
import {
  loadLaptops,
  resetLaptopsStorage,
  saveLaptops,
} from './utils/storage.js';
import Header from './components/Header.jsx';
import TabAhpRecommendation from './components/ahp/TabAhpRecommendation.jsx';
import TabRanking from './components/ranking/TabRanking.jsx';
import TabTransparency from './components/transparency/TabTransparency.jsx';
import TabAlternatives from './components/alternatives/TabAlternatives.jsx';
import TabSensitivity from './components/sensitivity/TabSensitivity.jsx';

function createTemplateMatrix(templateId) {
  const found =
    templatesData.find((t) => t.id === templateId) || templatesData[0];
  return buildPairwiseMatrix(criteriaData.length, found.upperTriangle);
}

export default function App() {
  const [activeTab, setActiveTab] = useState('rekomendasi');
  const [laptops, setLaptops] = useState(() => loadLaptops(defaultLaptopsData));
  const [activeTemplateId, setActiveTemplateId] = useState(templatesData[0].id);
  const [activeMatrix, setActiveMatrix] = useState(() =>
    createTemplateMatrix(templatesData[0].id)
  );
  const [isCustomMatrix, setIsCustomMatrix] = useState(false);
  const [isManualEditorOpen, setIsManualEditorOpen] = useState(false);

  useEffect(() => {
    saveLaptops(laptops);
  }, [laptops]);

  const activeTemplate = useMemo(
    () =>
      templatesData.find((t) => t.id === activeTemplateId) || templatesData[0],
    [activeTemplateId]
  );

  const baseTemplateMatrix = useMemo(
    () => createTemplateMatrix(activeTemplateId),
    [activeTemplateId]
  );

  // Single Source of Truth: hitung AHP & TOPSIS hanya dari activeMatrix 6x6
  const ahpResult = useMemo(
    () => calculateAHPFromMatrix(activeMatrix),
    [activeMatrix]
  );

  const topsisResult = useMemo(() => {
    if (!ahpResult.isConsistent || laptops.length === 0) {
      return null;
    }
    return calculateTOPSIS(laptops, criteriaData, ahpResult.weights);
  }, [ahpResult, laptops]);

  const isModifiedFromDefault = useMemo(() => {
    return JSON.stringify(laptops) !== JSON.stringify(defaultLaptopsData);
  }, [laptops]);

  const isDefaultUntouched =
    activeTemplateId === templatesData[0].id &&
    !isCustomMatrix &&
    !isManualEditorOpen;

  const handleChangeTab = (nextTab) => {
    setActiveTab(nextTab);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSelectTemplate = (templateId) => {
    setActiveTemplateId(templateId);
    setActiveMatrix(createTemplateMatrix(templateId));
    setIsCustomMatrix(false);
    setIsManualEditorOpen(false);
  };

  const handleOpenCustomMode = () => {
    setIsManualEditorOpen(true);
  };

  const handleCloseCustomMode = () => {
    setIsManualEditorOpen(false);
  };

  const handleUpdateMatrixPair = (i, j, newValue) => {
    setActiveMatrix((prev) => updateMatrixPair(prev, i, j, newValue));
    setIsCustomMatrix(true);
  };

  const handleResetToDefault = () => {
    const defaultId = templatesData[0].id;
    setActiveTemplateId(defaultId);
    setActiveMatrix(createTemplateMatrix(defaultId));
    setIsCustomMatrix(false);
    setIsManualEditorOpen(false);
  };

  const handleResetToActiveTemplate = () => {
    setActiveMatrix(createTemplateMatrix(activeTemplateId));
    setIsCustomMatrix(false);
  };

  const handleAddLaptop = (newLaptop) => {
    setLaptops((prev) => [...prev, newLaptop]);
  };

  const handleUpdateLaptop = (originalId, updatedLaptop) => {
    setLaptops((prev) =>
      prev.map((item) => (item.id === originalId ? updatedLaptop : item))
    );
  };

  const handleDeleteLaptop = (laptopId) => {
    setLaptops((prev) => {
      if (prev.length <= 2) return prev;
      return prev.filter((item) => item.id !== laptopId);
    });
  };

  const handleImportLaptops = (importedList) => {
    setLaptops(importedList);
  };

  const handleResetLaptops = () => {
    resetLaptopsStorage();
    setLaptops(defaultLaptopsData);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F5F2] text-[#1C1C1B]">
      {/* Top Navigation Bar (5 Pill Tabs — Single Column Centered) */}
      <Header
        activeTab={activeTab}
        onChangeTab={handleChangeTab}
        ahpResult={ahpResult}
        isDefaultUntouched={isDefaultUntouched}
        onResetPreferences={handleResetToDefault}
      />

      {/* Main Content Area (No Left Sidebar) */}
      <main className="flex-1">
        {activeTab === 'rekomendasi' && (
          <TabAhpRecommendation
            criteria={criteriaData}
            templates={templatesData}
            laptopCount={laptops.length}
            activeTemplateId={activeTemplateId}
            activeTemplate={activeTemplate}
            activeMatrix={activeMatrix}
            isCustomMatrix={isCustomMatrix}
            isManualEditorOpen={isManualEditorOpen}
            ahpResult={ahpResult}
            topsisResult={topsisResult}
            onSelectTemplate={handleSelectTemplate}
            onOpenCustomMode={handleOpenCustomMode}
            onCloseCustomMode={handleCloseCustomMode}
            onUpdateMatrixPair={handleUpdateMatrixPair}
            onResetToDefault={handleResetToDefault}
            onNavigateToRanking={() => handleChangeTab('peringkat')}
          />
        )}

        {activeTab === 'peringkat' && (
          <TabRanking
            criteria={criteriaData}
            activeTemplate={activeTemplate}
            isCustomMatrix={isCustomMatrix}
            ahpResult={ahpResult}
            topsisResult={topsisResult}
            onBackToRecommendation={() => handleChangeTab('rekomendasi')}
            onGoToTransparency={() => handleChangeTab('tahapan')}
            onResetToDefault={handleResetToDefault}
          />
        )}

        {activeTab === 'tahapan' && (
          <TabTransparency
            criteria={criteriaData}
            activeMatrix={activeMatrix}
            baseTemplateMatrix={baseTemplateMatrix}
            activeTemplate={activeTemplate}
            isCustomMatrix={isCustomMatrix}
            ahpResult={ahpResult}
            topsisResult={topsisResult}
            onResetToTemplate={handleResetToActiveTemplate}
          />
        )}

        {activeTab === 'alternatif' && (
          <TabAlternatives
            laptops={laptops}
            criteria={criteriaData}
            isModifiedFromDefault={isModifiedFromDefault}
            onAddLaptop={handleAddLaptop}
            onUpdateLaptop={handleUpdateLaptop}
            onDeleteLaptop={handleDeleteLaptop}
            onImportLaptops={handleImportLaptops}
            onResetLaptops={handleResetLaptops}
          />
        )}

        {activeTab === 'sensitivitas' && (
          <TabSensitivity
            laptops={laptops}
            criteria={criteriaData}
            activeTemplate={activeTemplate}
            isCustomMatrix={isCustomMatrix}
            ahpResult={ahpResult}
            topsisResult={topsisResult}
            onResetToTemplate={handleResetToActiveTemplate}
          />
        )}
      </main>

      <footer className="border-t border-stone-200/70 bg-[#F5F5F2] mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-stone-500">
          <span>
            SPK Laptop SI — Sistem Pendukung Keputusan Mahasiswa Sistem Informasi (AHP &amp; TOPSIS)
          </span>
          <span>
            Presisi IEEE-754 penuh • {laptops.length} alternatif aktif
          </span>
        </div>
      </footer>
    </div>
  );
}
