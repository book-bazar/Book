import React, { createContext, useContext, useMemo, useState } from 'react';

const RegistrationContext = createContext(null);

export const RegistrationProvider = ({ children }) => {
  const [registration, setRegistration] = useState({ name: '', username: '', email: '', password: '', phone: '', emailVerified: false, phoneVerified: false, emailDemoOtp: '', phoneDemoOtp: '', emailOtpResendAt: 0, emailOtpAttempts: 0, emailOtpLockedUntil: 0, emailOtpRequiresNew: false, emailOtpMessage: '' });
  const updateRegistration = values => setRegistration(current => ({ ...current, ...values }));
  const clearPassword = () => setRegistration(current => ({ ...current, password: '' }));
  const value = useMemo(() => ({ registration, updateRegistration, clearPassword }), [registration]);
  return <RegistrationContext.Provider value={value}>{children}</RegistrationContext.Provider>;
};

export const useRegistration = () => {
  const context = useContext(RegistrationContext);
  if (!context) throw new Error('useRegistration must be used inside RegistrationProvider');
  return context;
};
