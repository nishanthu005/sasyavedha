import React, { useState, useRef, useEffect } from 'react';
import { FiCamera, FiTrash2, FiUploadCloud } from 'react-icons/fi';
import { deleteModuleHistory, detectDisease, getModuleHistory } from '../context/api';
import { useLang } from '../context/LanguageContext';
import { useLocation } from '../context/LocationContext';
import { getCropLabel, getDiseaseLabel } from '../context/cropLocalization';
import DiseaseAdvice from '../components/DiseaseAdvice';
import { M3ErrorBanner, M3PageHero, ModuleLogsCard } from '../components/M3UI';

const crops = ['Tomato', 'Potato', 'Pepper', 'Rice', 'Wheat', 'Maize', 'Cotton'];
const severityTag = { High: 'tag-red', Medium: 'tag-orange', Low: 'tag-green', None: 'tag-green' };

export default function DiseaseDetection() {
  const { t, lang } = useLang();
  const { defaultCrop } = useLocation();
  const [crop, setCrop] = useState(crops.includes(defaultCrop) ? defaultCrop : 'Tomato');
  const [result, setResult] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [imagePreview, setImagePreview] = useState(null);
  const [imageBase64, setImageBase64] = useState(null);
  const [fileMeta, setFileMeta] = useState(null);
  const [error, setError] = useState('');
  const fileRef = useRef();

  const loadLogs = () => getModuleHistory('disease').then(r => setLogs(r.data.logs || [])).catch(() => {});

  useEffect(() => { loadLogs(); }, []);

  useEffect(() => {
    if (crops.includes(defaultCrop)) setCrop(defaultCrop);
  }, [defaultCrop]);

  const handleFile = (file) => {
    if (!file || !file.type.startsWith('image/')) {
      setError('Please upload a valid image file (JPG, PNG, WebP).');
      return;
    }
    setError('');
    setFileMeta({ name: file.name, sizeKb: Math.max(1, Math.round(file.size / 1024)) });
    const reader = new FileReader();
    reader.onload = (e) => {
      const b64 = e.target.result.split(',')[1];
      setImagePreview(e.target.result);
      setImageBase64(b64);
      runAnalysis(b64);
    };
    reader.readAsDataURL(file);
  };

  const runAnalysis = async (b64 = imageBase64) => {
    if (!b64) {
      setError('Please upload a clear leaf image first.');
      return;
    }
    setLoading(true);
    setResult(null);
    setError('');
    try {
      const res = await detectDisease(crop, b64);
      setResult(res.data);
      loadLogs();
    } catch (err) {
      setError(err?.response?.data?.message || 'Backend not reachable. Start Flask server: cd backend && python app.py');
    }
    setLoading(false);
  };

  const handleDeleteLog = async (id) => {
    await deleteModuleHistory(id).catch(() => {});
    loadLogs();
  };

  const clearImage = () => {
    setImagePreview(null);
    setImageBase64(null);
    setFileMeta(null);
    setResult(null);
    setError('');
  };

  return (
    <div className="fade-in">
      <M3PageHero title={t.diseaseTitle} subtitle={t.diseaseSub} />

      <M3ErrorBanner message={error} />

      <div className="split-workbench">
        <div className="card" style={{ display: 'grid', gap: '16px' }}>
          <div>
            <label>{t.selectCrop}</label>
            <select className="select" value={crop} onChange={e => setCrop(e.target.value)}>
              {crops.map(c => <option key={c} value={c}>{getCropLabel(c, lang)}</option>)}
            </select>
          </div>

          <div>
            <label>{t.uploadImage}</label>
            <div
              onDragOver={e => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={e => { e.preventDefault(); setDragOver(false); handleFile(e.dataTransfer.files[0]); }}
              onClick={() => fileRef.current.click()}
              style={{
                position: 'relative',
                overflow: 'hidden',
                border: `1.5px dashed ${dragOver ? '#146C2E' : '#C9D2C9'}`,
                borderRadius: '12px',
                minHeight: '220px',
                padding: imagePreview ? '12px' : '28px 20px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: 'center',
                cursor: 'pointer',
                background: dragOver ? '#E9F5EC' : '#F8FAF8',
                transition: 'background 0.2s, border-color 0.2s',
              }}
            >
              {imagePreview ? (
                <>
                  <img src={imagePreview} alt="Uploaded leaf" style={{ maxHeight: '200px', maxWidth: '100%', borderRadius: '8px', objectFit: 'contain' }} />
                  {loading && <div className="scan-beam" />}
                </>
              ) : (
                <>
                  <FiUploadCloud size={26} color="var(--md-sys-color-primary)" style={{ marginBottom: '10px' }} />
                  <div style={{ color: '#111612', fontWeight: 700, fontSize: '14px' }}>{t.dropImage}</div>
                  <div style={{ color: 'var(--md-sys-color-on-surface-variant)', fontSize: '12.5px', marginTop: '4px' }}>
                    {t.clickBrowse} · JPG, PNG, WebP
                  </div>
                </>
              )}
            </div>
          </div>

          {fileMeta && (
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: 'var(--md-sys-color-on-surface-variant)', padding: '6px 10px', background: '#F4F7F4', borderRadius: '8px' }}>
              <span style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{fileMeta.name}</span>
              <span>{fileMeta.sizeKb} KB</span>
            </div>
          )}

          <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={e => handleFile(e.target.files[0])} />

          <div style={{ display: 'flex', gap: '10px' }}>
            <button type="button" className="btn btn-green" onClick={() => runAnalysis()} disabled={loading} style={{ flex: 1 }}>
              {loading ? <><span className="spinner" /> {t.analyzing}</> : <><FiCamera size={15} /> {t.analyzeNow}</>}
            </button>
            {imagePreview && (
              <button type="button" className="btn btn-outline" onClick={clearImage}>
                <FiTrash2 size={15} /> {t.clear}
              </button>
            )}
          </div>
        </div>

        <div>
          {loading && (
            <div className="card expr-rise" style={{ padding: '48px 24px', textAlign: 'center' }}>
              <div className="spinner" style={{ width: '32px', height: '32px', margin: '0 auto 12px' }} />
              <div style={{ fontSize: '15px', fontWeight: 700 }}>{t.runningCNN}</div>
              <div style={{ fontSize: '13px', color: 'var(--md-sys-color-on-surface-variant)', marginTop: '4px' }}>
                Analyzing {getCropLabel(crop, lang)} leaf image...
              </div>
            </div>
          )}

          {!loading && !result && (
            <div className="card card-tonal" style={{ padding: '56px 24px', textAlign: 'center' }}>
              <div style={{ fontWeight: 700, fontSize: '15.5px', marginBottom: '6px' }}>{t.uploadToStart}</div>
              <div style={{ fontSize: '13.5px', color: 'var(--md-sys-color-on-surface-variant)', maxWidth: '360px', margin: '0 auto' }}>
                Select a crop and upload a clear leaf photo in natural daylight to view symptoms and treatment guidance.
              </div>
            </div>
          )}

          {!loading && result && (
            <div className="expr-rise" style={{ display: 'grid', gap: '14px' }}>
              <div className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', marginBottom: '14px', flexWrap: 'wrap' }}>
                  <div>
                    <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--md-sys-color-outline)', textTransform: 'uppercase' }}>
                      {getCropLabel(result.crop, lang)}
                    </div>
                    <div style={{ fontSize: '24px', fontWeight: 800, marginTop: '2px' }}>
                      {getDiseaseLabel(result.disease, lang)}
                    </div>
                    {result.pathogen && result.pathogen !== 'None' && (
                      <div style={{ fontSize: '13px', color: 'var(--md-sys-color-on-surface-variant)', fontStyle: 'italic' }}>
                        {result.pathogen}
                      </div>
                    )}
                  </div>
                  <span className={`tag ${severityTag[result.severity] || 'tag-green'}`} style={{ borderRadius: '6px' }}>
                    {result.severity} Severity
                  </span>
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12.5px', fontWeight: 700, marginBottom: '6px' }}>
                    <span>Confidence</span>
                    <span>{result.confidence}%</span>
                  </div>
                  <div className="progress-bar" style={{ height: '7px' }}>
                    <div className="progress-fill" style={{ width: `${result.confidence}%`, background: '#146C2E' }} />
                  </div>
                </div>
              </div>

              <DiseaseAdvice result={result} />
            </div>
          )}
        </div>
      </div>

      <ModuleLogsCard
        title="Disease Detection Logs"
        logs={logs}
        onSelect={(log) => { if (log.payload?.disease) setResult(log.payload); }}
        onDelete={handleDeleteLog}
      />
    </div>
  );
}
