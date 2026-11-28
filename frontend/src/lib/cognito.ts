import {
  CognitoUserPool,
  CognitoUser,
  AuthenticationDetails,
  CognitoUserAttribute,
  CognitoUserSession,
} from 'amazon-cognito-identity-js';

const USER_POOL_ID = process.env.NEXT_PUBLIC_COGNITO_USER_POOL_ID || '';
const CLIENT_ID = process.env.NEXT_PUBLIC_COGNITO_CLIENT_ID || '';
export const ALLOW_DEV_AUTH = process.env.NEXT_PUBLIC_ALLOW_DEV_AUTH !== 'false';

function isPlaceholder(val: string): boolean {
  return !val || val.includes('xxxx');
}

export const isCognitoConfigured =
  !isPlaceholder(USER_POOL_ID) && !isPlaceholder(CLIENT_ID);

function getUserPool(): CognitoUserPool {
  if (!isCognitoConfigured) {
    throw new Error('Amazon Cognito belum dikonfigurasi pada environment variables.');
  }
  return new CognitoUserPool({
    UserPoolId: USER_POOL_ID,
    ClientId: CLIENT_ID,
  });
}

export function signUpWithCognito(
  email: string,
  password: string,
  fullName: string
): Promise<void> {
  return new Promise((resolve, reject) => {
    const pool = getUserPool();
    const attributes = [
      new CognitoUserAttribute({ Name: 'email', Value: email }),
      new CognitoUserAttribute({ Name: 'name', Value: fullName }),
    ];

    pool.signUp(email, password, attributes, [], (err) => {
      if (err) {
        reject(new Error(err.message || 'Gagal mendaftar di Amazon Cognito.'));
        return;
      }
      resolve();
    });
  });
}

export function confirmSignUpWithCognito(email: string, code: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const pool = getUserPool();
    const cognitoUser = new CognitoUser({ Username: email, Pool: pool });
    cognitoUser.confirmRegistration(code, true, (err) => {
      if (err) {
        reject(new Error(err.message || 'Kode verifikasi tidak valid.'));
        return;
      }
      resolve();
    });
  });
}

export function signInWithCognito(
  email: string,
  password: string
): Promise<{ idToken: string; email: string }> {
  return new Promise((resolve, reject) => {
    const pool = getUserPool();
    const cognitoUser = new CognitoUser({ Username: email, Pool: pool });
    const authDetails = new AuthenticationDetails({
      Username: email,
      Password: password,
    });

    cognitoUser.authenticateUser(authDetails, {
      onSuccess(session: CognitoUserSession) {
        resolve({
          idToken: session.getIdToken().getJwtToken(),
          email,
        });
      },
      onFailure(err) {
        reject(new Error(err.message || 'Email atau kata sandi salah.'));
      },
    });
  });
}

export function getCurrentCognitoSession(): Promise<{
  idToken: string;
  email: string;
} | null> {
  if (!isCognitoConfigured) return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const pool = getUserPool();
      const currentUser = pool.getCurrentUser();
      if (!currentUser) {
        resolve(null);
        return;
      }
      currentUser.getSession((err: Error | null, session: CognitoUserSession | null) => {
        if (err || !session || !session.isValid()) {
          resolve(null);
          return;
        }
        const payload = session.getIdToken().decodePayload();
        resolve({
          idToken: session.getIdToken().getJwtToken(),
          email: String(payload.email || currentUser.getUsername()),
        });
      });
    } catch {
      resolve(null);
    }
  });
}

export function signOutCognito(): void {
  if (!isCognitoConfigured) return;
  try {
    const pool = getUserPool();
    const currentUser = pool.getCurrentUser();
    currentUser?.signOut();
  } catch {
    // Abaikan jika gagal sign out
  }
}
