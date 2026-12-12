import React, { useState } from 'react';
import { FiCalendar, FiCheck, FiMapPin, FiSearch, FiX } from 'react-icons/fi';
import { GiPlantRoots } from 'react-icons/gi';
import { useLocation } from '../context/LocationContext';
import { useLang } from '../context/LanguageContext';

export default function LocationChanger({ onClose }) {
  const {
    state, district, season, defaultCrop,
    setState, setDistrict, setSeason, setDefaultCrop,
    availableCrops, allStates, locationData,
  } = useLocation();
  const { t } = useLang();

  const [tempState, setTempState] = useState(state);
  const [tempDistrict, setTempDistrict] = useState(district);
  const [tempSeason, setTempSeason] = useState(season);
  const [tempCrop, setTempCrop] = useState(defaultCrop);
  const [search, setSearch] = useState('');

  const tempDistricts = locationData[tempState]?.districts || [];
  const tempSeasons = locationData[tempState]?.seasons || [];

  const seasonDesc = {
    Kharif: t.kharifDesc || 'Monsoon · Jun–Oct',
    Rabi: t.rabiDesc || 'Winter · Nov–Mar',
    Zaid: t.zaidDesc || 'Spring · Mar–Jun',
    Summer: t.summerDesc || 'Dry · Mar–Jun',
    Boro: t.boroDesc || 'Winter Paddy · Dec–May',
  };

  const handleStateClick = (s) => {
    setTempState(s);
    setTempDistrict(locationData[s]?.districts[0] || '');
    setTempSeason(locationData[s]?.seasons[0] || 'Kharif');
    if (locationData[s]?.defaultCrop) {
      setTempCrop(locationData[s].defaultCrop);
    }
  };

  const handleApply = () => {
    setState(tempState);
    setDistrict(tempDistrict);
    setSeason(tempSeason);
    setDefaultCrop(tempCrop);
    onClose();
  };

  const q = search.trim().toLowerCase();
  const filteredStates = allStates.filter(s =>
    s.toLowerCase().includes(q) ||
    (locationData[s]?.districts || []).some(d => d.toLowerCase().includes(q))
  );

  return (
    <div className="m3-modal-backdrop" onClick={onClose}>
      <div
        className="m3-modal-dialog"
        style={{
          width: '980px',
          maxWidth: '94vw',
          height: 'min(700px, 88vh)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
        }}
        onClick={e => e.stopPropagation()}
      >
        <div className="page-hero-banner" style={{ margin: '14px 14px 0', borderRadius: '16px', padding: '20px 24px', flexShrink: 0 }}>
          <div className="gaussian-beams" aria-hidden="true">
            <span className="g-beam gb1" />
            <span className="g-beam gb2" />
            <span className="g-beam gb3" />
          </div>
          <div className="noise-overlay" aria-hidden="true" />
          <div style={{ position: 'relative', zIndex: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: 'rgba(255,255,255,0.14)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <FiMapPin size={20} color="#A6F4B9" />
              </div>
              <div>
                <div style={{ fontSize: '20px', fontWeight: 700, color: '#FFFFFF', letterSpacing: '-0.02em' }}>{t.changeLocation}</div>
                <div style={{ fontSize: '13px', color: 'rgba(248, 250, 248, 0.78)', marginTop: '2px' }}>
                  {tempDistrict}, {tempState} · {tempSeason} · {tempCrop}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: '1 1 260px', maxWidth: '380px', justifyContent: 'flex-end' }}>
              <div style={{ position: 'relative', flex: 1 }}>
                <FiSearch size={14} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'rgba(255,255,255,0.65)' }} />
                <input
                  type="text"
                  placeholder={t.searchState || 'Search state or district...'}
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '9px 12px 9px 34px',
                    borderRadius: '10px',
                    background: 'rgba(255,255,255,0.14)',
                    border: '1px solid rgba(255,255,255,0.22)',
                    color: '#FFFFFF',
                    fontSize: '13px',
                  }}
                />
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                style={{
                  background: 'rgba(255,255,255,0.12)',
                  border: '1px solid rgba(255,255,255,0.22)',
                  color: '#FFFFFF',
                  borderRadius: '10px',
                  width: '36px',
                  height: '36px',
                  flexShrink: 0,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <FiX size={17} />
              </button>
            </div>
          </div>
        </div>

        <div className="location-modal-body" style={{ marginTop: '14px' }}>
          {/* Spacious State List */}
          <div className="location-state-pane" style={{ width: '270px', padding: '12px' }}>
            <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--md-sys-color-outline)', textTransform: 'uppercase', letterSpacing: '0.07em', padding: '4px 10px 8px' }}>
              States ({filteredStates.length})
            </div>
            <div style={{ flex: 1, overflowY: 'auto', display: 'grid', gap: '3px', alignContent: 'start' }}>
              {filteredStates.map(s => {
                const active = tempState === s;
                const dCount = locationData[s]?.districts?.length || 0;
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => handleStateClick(s)}
                    className="expr-chip"
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      padding: '10px 12px',
                      borderRadius: '10px',
                      border: `1px solid ${active ? 'var(--md-sys-color-primary)' : 'transparent'}`,
                      cursor: 'pointer',
                      background: active ? '#EAF4ED' : 'transparent',
                      color: active ? 'var(--md-sys-color-primary)' : 'var(--md-sys-color-on-surface)',
                      fontSize: '13.5px',
                      fontWeight: active ? 700 : 500,
                      fontFamily: 'inherit',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <span>{s}</span>
                    <span style={{ fontSize: '11px', opacity: 0.7 }}>{dCount}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Spacious Right Selection Pane */}
          <div style={{ flex: 1, padding: '24px 28px', overflowY: 'auto', display: 'grid', gap: '26px', alignContent: 'start' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <label style={{ marginBottom: 0 }}>{t.selectDistrict}</label>
                <span className="tag tag-gray" style={{ borderRadius: '6px' }}>{tempDistricts.length} districts</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(155px, 1fr))', gap: '10px' }}>
                {tempDistricts.map(d => {
                  const selected = tempDistrict === d;
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setTempDistrict(d)}
                      className="expr-chip"
                      style={{
                        padding: '11px 14px',
                        borderRadius: '10px',
                        border: `1px solid ${selected ? 'var(--md-sys-color-primary)' : '#DCE1DC'}`,
                        background: selected ? '#EAF4ED' : '#FFFFFF',
                        color: selected ? 'var(--md-sys-color-primary)' : 'var(--md-sys-color-on-surface)',
                        fontSize: '13.5px',
                        fontWeight: selected ? 700 : 500,
                        cursor: 'pointer',
                        fontFamily: 'inherit',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '8px',
                      }}
                    >
                      <span>{d}</span>
                      {selected && <FiCheck size={14} />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label style={{ marginBottom: '10px' }}><FiCalendar size={12} style={{ verticalAlign: '-1px', marginRight: '5px' }} /> {t.selectSeason}</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(175px, 1fr))', gap: '10px' }}>
                {tempSeasons.map(s => {
                  const selected = tempSeason === s;
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setTempSeason(s)}
                      className="expr-chip"
                      style={{
                        padding: '12px 16px',
                        borderRadius: '12px',
                        textAlign: 'left',
                        border: `1px solid ${selected ? 'var(--md-sys-color-primary)' : '#DCE1DC'}`,
                        background: selected ? '#EAF4ED' : '#FFFFFF',
                        color: 'var(--md-sys-color-on-surface)',
                        cursor: 'pointer',
                        fontFamily: 'inherit',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontWeight: 700, fontSize: '14px', color: selected ? 'var(--md-sys-color-primary)' : 'inherit' }}>{s}</span>
                        {selected && <FiCheck size={14} color="var(--md-sys-color-primary)" />}
                      </div>
                      {seasonDesc[s] && (
                        <div style={{ fontSize: '11.5px', color: 'var(--md-sys-color-on-surface-variant)', marginTop: '3px' }}>
                          {seasonDesc[s]}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label style={{ marginBottom: '10px' }}><GiPlantRoots size={13} style={{ verticalAlign: '-2px', marginRight: '5px' }} /> {t.defaultCrop}</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '9px' }}>
                {availableCrops.map(c => {
                  const selected = tempCrop === c;
                  return (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setTempCrop(c)}
                      className="expr-chip"
                      style={{
                        padding: '9px 16px',
                        borderRadius: '10px',
                        border: `1px solid ${selected ? '#146C2E' : '#DCE1DC'}`,
                        background: selected ? '#146C2E' : '#FFFFFF',
                        color: selected ? '#FFFFFF' : 'var(--md-sys-color-on-surface)',
                        fontSize: '13px',
                        fontWeight: 700,
                        cursor: 'pointer',
                        fontFamily: 'inherit',
                      }}
                    >
                      {c}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        <div style={{ padding: '14px 24px', borderTop: '1px solid #EAECEA', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', background: '#F8FAF8', flexWrap: 'wrap' }}>
          <div style={{ fontSize: '13px', color: 'var(--md-sys-color-on-surface-variant)' }}>
            Selected: <strong style={{ color: '#111612' }}>{tempDistrict}, {tempState}</strong> ({tempSeason} · {tempCrop})
          </div>
          <div style={{ display: 'flex', gap: '10px' }}>
            <button type="button" className="btn btn-outline" onClick={onClose}>{t.cancel || 'Cancel'}</button>
            <button type="button" className="btn btn-green" onClick={handleApply}>{t.applyLocation || 'Apply Location'}</button>
          </div>
        </div>
      </div>
    </div>
  );
}
