const resolveUserProfile = ({
  userDetails = {},
  fallbackProfile = {},
  registration = {},
  storedUsername = '',
} = {}) => {
  const resolvedName =
    userDetails?.name ||
    fallbackProfile?.name ||
    registration?.name ||
    storedUsername ||
    '';

  const resolvedEmail =
    userDetails?.email ||
    fallbackProfile?.email ||
    registration?.email ||
    '';

  const resolvedPhone =
    userDetails?.phone ||
    userDetails?.mobile ||
    fallbackProfile?.phone ||
    fallbackProfile?.mobile ||
    registration?.phone ||
    registration?.mobile ||
    '';

  const resolvedUsername =
    userDetails?.username ||
    fallbackProfile?.username ||
    registration?.username ||
    storedUsername ||
    (resolvedName ? resolvedName.replace(/\s+/g, '').toLowerCase() : '');

  const emailVerified = typeof userDetails?.emailVerified === 'boolean'
    ? userDetails.emailVerified
    : typeof userDetails?.isEmailVerified === 'boolean'
      ? userDetails.isEmailVerified
      : Boolean(fallbackProfile?.emailVerified);
  const phoneVerified = typeof userDetails?.phoneVerified === 'boolean'
      ? userDetails.phoneVerified
      : typeof userDetails?.isMobileVerified === 'boolean'
        ? userDetails.isMobileVerified
        : typeof fallbackProfile?.phoneVerified === 'boolean'
          ? fallbackProfile.phoneVerified
          : true;

  return {
    name: resolvedName,
    email: resolvedEmail,
    mobile: resolvedPhone,
    phone: resolvedPhone,
    username: resolvedUsername,
    isEmailVerified: emailVerified,
    isMobileVerified: phoneVerified,
  };
};

module.exports = {
  resolveUserProfile,
};
module.exports.default = resolveUserProfile;
