const LOCKOUT_STAGE_ONE_MS = 60 * 1000;
const LOCKOUT_STAGE_TWO_MS = 12 * 60 * 60 * 1000;
const LOCKOUT_STAGE_THREE_MS = 24 * 60 * 60 * 1000;
const LOCKOUT_RETRY_LIMIT = 10;
const LOCKOUT_STAGES = [
  { maxFailures: 2, nextStage: 1, durationMs: LOCKOUT_STAGE_ONE_MS },
  { maxFailures: 2, nextStage: 2, durationMs: LOCKOUT_STAGE_TWO_MS },
  { maxFailures: 1, nextStage: 3, durationMs: LOCKOUT_STAGE_THREE_MS },
];

const getLockoutSettings = stage => LOCKOUT_STAGES[Number(stage)] || LOCKOUT_STAGES[0];
const getLockoutUntil = state => state?.loginLockedUntil || null;

const getRemainingLockoutMs = (state, now = new Date()) => {
  const lockedUntil = getLockoutUntil(state);
  return lockedUntil ? Math.max(0, new Date(lockedUntil).getTime() - now.getTime()) : 0;
};

const formatLockoutMessage = remainingMs => {
  const totalSeconds = Math.max(1, Math.ceil(remainingMs / 1000));
  if (totalSeconds >= 3600) {
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.ceil((totalSeconds % 3600) / 60);
    return `Login is temporarily locked. Try again in ${hours} hour${hours === 1 ? '' : 's'}${minutes ? ` and ${minutes} minute${minutes === 1 ? '' : 's'}` : ''}.`;
  }
  if (totalSeconds >= 60) {
    const minutes = Math.ceil(totalSeconds / 60);
    return `Login is temporarily locked. Try again in ${minutes} minute${minutes === 1 ? '' : 's'}.`;
  }
  return `Login is temporarily locked. Try again in ${totalSeconds} second${totalSeconds === 1 ? '' : 's'}.`;
};

const findActiveLockout = async (Model, userId, now = new Date()) => (
  Model.findOne({
    _id: userId,
    loginLockedUntil: { $gt: now },
  }).select('loginLockedUntil')
);

const clearExpiredLockout = async (Model, userId, now) => {
  await Model.updateOne(
    { _id: userId, loginLockedUntil: { $lte: now } },
    [
      {
        $set: {
          failedLoginAttempts: 0,
          loginLockoutStage: {
            $cond: [{ $gte: [{ $ifNull: ['$loginLockoutStage', 0] }, 3] }, 0, { $ifNull: ['$loginLockoutStage', 0] }],
          },
          loginLockedUntil: null,
        },
      },
    ]
  );
};

const recordFailedLogin = async (Model, userId, now = new Date()) => {
  for (let attempt = 0; attempt < LOCKOUT_RETRY_LIMIT; attempt += 1) {
    await clearExpiredLockout(Model, userId, now);

    const state = await Model.findById(userId)
      .select('failedLoginAttempts loginLockoutStage loginLockedUntil');
    if (!state) return { locked: false };

    const remainingMs = getRemainingLockoutMs(state, now);
    if (remainingMs > 0) return { locked: true, remainingMs };

    const stage = Number(state.loginLockoutStage || 0);
    const stageSettings = getLockoutSettings(stage);
    const failures = Number(state.failedLoginAttempts || 0);
    const nextFailures = failures + 1;
    const shouldLock = nextFailures >= stageSettings.maxFailures;
    const filter = {
      _id: userId,
      loginLockoutStage: stage === 0 ? { $in: [null, 0] } : stage,
      failedLoginAttempts: failures === 0 ? { $in: [null, 0] } : failures,
      $or: [
        { loginLockedUntil: null },
        { loginLockedUntil: { $exists: false } },
        { loginLockedUntil: { $lte: now } },
      ],
    };
    const update = shouldLock
      ? {
        $set: {
          failedLoginAttempts: 0,
          loginLockoutStage: stageSettings.nextStage,
          loginLockedUntil: new Date(now.getTime() + stageSettings.durationMs),
        },
      }
      : { $set: { failedLoginAttempts: nextFailures } };

    const updatedState = await Model.findOneAndUpdate(filter, update, { new: true })
      .select('failedLoginAttempts loginLockoutStage loginLockedUntil');
    if (updatedState) {
      const nextRemainingMs = getRemainingLockoutMs(updatedState, now);
      return { locked: nextRemainingMs > 0, remainingMs: nextRemainingMs };
    }
  }

  const activeLockout = await findActiveLockout(Model, userId, now);
  if (activeLockout) {
    return {
      locked: true,
      remainingMs: getRemainingLockoutMs(activeLockout, now),
    };
  }
  throw new Error('Unable to safely update login failure state');
};

const resetLoginFailures = async (Model, userId, now = new Date()) => (
  Model.findOneAndUpdate(
    {
      _id: userId,
      $or: [
        { loginLockedUntil: null },
        { loginLockedUntil: { $exists: false } },
        { loginLockedUntil: { $lte: now } },
      ],
    },
    {
      $set: {
        failedLoginAttempts: 0,
        loginLockoutStage: 0,
        loginLockedUntil: null,
      },
    },
    { new: true }
  )
);

module.exports = {
  findActiveLockout,
  formatLockoutMessage,
  getLockoutSettings,
  getRemainingLockoutMs,
  recordFailedLogin,
  resetLoginFailures,
};
