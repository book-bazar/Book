const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const test = require('node:test');

const apiRoot = path.resolve(__dirname, '..');
const firebaseConfigPath = path.join(apiRoot, 'config', 'firebase.js');
const keyPair = crypto.generateKeyPairSync('rsa', {
  modulusLength: 2048,
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  publicKeyEncoding: { type: 'spki', format: 'pem' },
});

const createServiceAccount = projectId => JSON.stringify({
  type: 'service_account',
  project_id: projectId,
  private_key_id: 'test-key-id',
  private_key: keyPair.privateKey,
  client_email: `firebase-adminsdk@${projectId}.iam.gserviceaccount.com`,
  client_id: '123456789',
  token_uri: 'https://oauth2.googleapis.com/token',
});

const runFirebaseConfig = ({ nodeEnv, envCredentials, localCredentials }) => {
  const script = `
    const assert = require('node:assert/strict');
    const fs = require('node:fs');
    const path = require('node:path');
    const options = JSON.parse(process.argv[1]);
    const credentialPath = path.join(options.apiRoot, 'config', 'firebase-service-account.json');
    const existsSync = fs.existsSync;
    const readFileSync = fs.readFileSync;
    if (process.env.MOCK_LOCAL_CREDENTIALS) {
      fs.existsSync = target => path.resolve(target) === credentialPath || existsSync(target);
      fs.readFileSync = (target, ...args) => path.resolve(target) === credentialPath
        ? process.env.MOCK_LOCAL_CREDENTIALS
        : readFileSync(target, ...args);
    }
    const logs = [];
    for (const method of ['info', 'warn', 'error']) {
      console[method] = (...values) => logs.push(values.map(value => (
        typeof value === 'string' ? value : JSON.stringify(value)
      )).join(' '));
    }
    const config = require(options.firebaseConfigPath);
    const admin = require(require.resolve('firebase-admin', { paths: [options.apiRoot] }));
    const initialAppCount = admin.getApps().length;
    delete require.cache[require.resolve(options.firebaseConfigPath)];
    const reloadedConfig = require(options.firebaseConfigPath);
    process.stdout.write(JSON.stringify({
      initialized: config.isInitialized(),
      projectId: config.getProjectId(),
      reloadInitialized: reloadedConfig.isInitialized(),
      appCount: admin.getApps().length,
      initialAppCount,
      logs,
    }));
  `;
  const env = { ...process.env, NODE_ENV: nodeEnv };
  delete env.FIREBASE_SERVICE_ACCOUNT_JSON;
  delete env.FIREBASE_PROJECT_ID;
  delete env.MOCK_LOCAL_CREDENTIALS;
  if (envCredentials) env.FIREBASE_SERVICE_ACCOUNT_JSON = envCredentials;
  if (localCredentials) env.MOCK_LOCAL_CREDENTIALS = localCredentials;

  const result = spawnSync(process.execPath, [
    '-e',
    script,
    JSON.stringify({ apiRoot, firebaseConfigPath }),
  ], {
    cwd: os.tmpdir(),
    env,
    encoding: 'utf8',
  });

  assert.equal(result.status, 0, result.stderr);
  return JSON.parse(result.stdout);
};

test('local development loads the API-root service-account file before the environment value', () => {
  const result = runFirebaseConfig({
    nodeEnv: 'development',
    envCredentials: createServiceAccount('environment-project'),
    localCredentials: createServiceAccount('local-project'),
  });

  assert.equal(result.initialized, true, JSON.stringify(result.logs));
  assert.equal(result.projectId, 'local-project');
  assert.equal(result.reloadInitialized, true);
  assert.equal(result.appCount, 1);
  assert.equal(result.initialAppCount, 1);
});

test('production prefers FIREBASE_SERVICE_ACCOUNT_JSON over the local file', () => {
  const result = runFirebaseConfig({
    nodeEnv: 'production',
    envCredentials: createServiceAccount('render-project'),
    localCredentials: createServiceAccount('local-project'),
  });

  assert.equal(result.initialized, true, JSON.stringify(result.logs));
  assert.equal(result.projectId, 'render-project');
  assert.equal(result.appCount, 1);
});

test('invalid environment JSON disables Firebase without logging credentials', () => {
  const invalidValue = '{"private_key":"must-not-be-logged"';
  const result = runFirebaseConfig({
    nodeEnv: 'production',
    envCredentials: invalidValue,
  });

  assert.equal(result.initialized, false);
  assert.equal(result.appCount, 0);
  assert.match(result.logs.join('\n'), /FIREBASE_SERVICE_ACCOUNT_JSON must contain valid JSON/);
  assert.equal(result.logs.join('\n').includes('must-not-be-logged'), false);
});

test('missing credentials clearly disable Firebase notifications', () => {
  const result = runFirebaseConfig({ nodeEnv: 'development' });

  assert.equal(result.initialized, false);
  assert.equal(result.appCount, 0);
  assert.match(result.logs.join('\n'), /Firebase Admin credentials are missing/);
});

test('local development ignores the production environment variable when its key file is missing', () => {
  const result = runFirebaseConfig({
    nodeEnv: 'development',
    envCredentials: '{"malformed":',
  });

  assert.equal(result.initialized, false);
  assert.equal(result.appCount, 0);
  assert.match(result.logs.join('\n'), /Add a valid service-account JSON file/);
  assert.doesNotMatch(result.logs.join('\n'), /FIREBASE_SERVICE_ACCOUNT_JSON must contain valid JSON/);
});
