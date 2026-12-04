import { useContext } from 'react';
import { ToastContext } from './toastContextTypes';

/** Use toasts from shared providers that also render in isolated test harnesses. */
export const useOptionalToast = () => useContext(ToastContext);
