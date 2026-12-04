import React, { useEffect, useLayoutEffect } from 'react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { resetTransientState } from '@/store/slices/uiSlice';

/** Applies persistent global display settings before paint and resets transient session state. */
export const GlobalEffects: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const settings = useAppSelector((state) => state.settings.config);
  const dispatch = useAppDispatch();

  useLayoutEffect(() => {
    document.documentElement.style.fontSize =
      settings.fontSize === 'small' ? '14px' :
      settings.fontSize === 'large' ? '18px' : '16px';

    if (settings.highContrast) document.documentElement.classList.add('contrast-more');
    else document.documentElement.classList.remove('contrast-more');
  }, [settings]);

  useEffect(() => {
    dispatch(resetTransientState());
  }, [dispatch]);

  return <>{children}</>;
};
