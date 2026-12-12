import React, { createContext, useContext, useState } from 'react';
import locationData from './locationData';

const LocationContext = createContext();

const DEFAULT_STATE = 'Karnataka';
const DEFAULT_DISTRICT = 'Bengaluru';
const DEFAULT_SEASON = 'Kharif';

export const AVAILABLE_CROPS = ['Rice', 'Wheat', 'Maize', 'Tomato', 'Cotton', 'Sugarcane', 'Soybean'];

export function LocationProvider({ children }) {
  const [state, setState] = useState(DEFAULT_STATE);
  const [district, setDistrict] = useState(DEFAULT_DISTRICT);
  const [season, setSeason] = useState(DEFAULT_SEASON);
  const [defaultCrop, setDefaultCropState] = useState(() => {
    try {
      return localStorage.getItem('sasyavedha_default_crop') || locationData[DEFAULT_STATE]?.defaultCrop || 'Rice';
    } catch {
      return 'Rice';
    }
  });

  const stateInfo = locationData[state] || {};
  const districts = stateInfo.districts || [];
  const seasons = stateInfo.seasons || ['Kharif', 'Rabi'];

  const setDefaultCrop = (crop) => {
    setDefaultCropState(crop);
    try {
      localStorage.setItem('sasyavedha_default_crop', crop);
    } catch {}
  };

  const changeState = (newState) => {
    setState(newState);
    const info = locationData[newState];
    if (info) {
      setDistrict(info.districts[0]);
      setSeason(info.seasons[0]);
      if (info.defaultCrop) {
        setDefaultCrop(info.defaultCrop);
      }
    }
  };

  return (
    <LocationContext.Provider value={{
      state, district, season,
      setState: changeState,
      setDistrict,
      setSeason,
      districts,
      seasons,
      defaultCrop,
      setDefaultCrop,
      availableCrops: AVAILABLE_CROPS,
      allStates: Object.keys(locationData),
      locationData,
    }}>
      {children}
    </LocationContext.Provider>
  );
}

export function useLocation() {
  return useContext(LocationContext);
}
