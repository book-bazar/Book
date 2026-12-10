import React, { createContext, useContext, useMemo, useState } from 'react';

const PasswordResetContext = createContext(null);

export const PasswordResetProvider = ({ children }) => {
  const [reset, setReset] = useState({ method: 'email', email: '', phone: '', resetToken: '', emailOtpResendAt: 0, emailOtpAttempts: 0, emailOtpLockedUntil: 0, emailOtpRequiresNew: false, emailOtpMessage: '', phoneOtpResendAt: 0, phoneOtpMessage: '' });
  const updateReset = values => setReset(current => ({ ...current, ...values }));
  const value = useMemo(() => ({ reset, updateReset }), [reset]);
  return <PasswordResetContext.Provider value={value}>{children}</PasswordResetContext.Provider>;
};

export const usePasswordReset = () => {
  const context = useContext(PasswordResetContext);
  if (!context) throw new Error('usePasswordReset must be used inside PasswordResetProvider');
  return context;
};
