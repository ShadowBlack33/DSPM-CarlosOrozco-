import { useContext } from 'react';
import { TrackingContext } from '../context/TrackingContext';

export function useTracking() {
  const ctx = useContext(TrackingContext);
  if (!ctx) throw new Error('useTracking debe usarse dentro de <TrackingProvider>');
  return ctx;
}
