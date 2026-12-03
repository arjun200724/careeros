export interface FirebaseEnvConfig {
  apiKey: string;
  projectId: string;
  appId: string;
  authDomain: string;
  firestoreDatabaseId: string;
  storageBucket: string;
  messagingSenderId: string;
  measurementId: string;
  oAuthClientId: string;
  recaptchaSiteKey: string;
}

export function getFirebaseConfig(): FirebaseEnvConfig {
  return {
    apiKey: (import.meta.env.VITE_FIREBASE_API_KEY as string) || '',
    projectId: (import.meta.env.VITE_FIREBASE_PROJECT_ID as string) || '',
    appId: (import.meta.env.VITE_FIREBASE_APP_ID as string) || '',
    authDomain: (import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string) || '',
    firestoreDatabaseId: (import.meta.env.VITE_FIREBASE_FIRESTORE_DATABASE_ID as string) || '',
    storageBucket: (import.meta.env.VITE_FIREBASE_STORAGE_BUCKET as string) || '',
    messagingSenderId: (import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID as string) || '',
    measurementId: (import.meta.env.VITE_FIREBASE_MEASUREMENT_ID as string) || '',
    oAuthClientId: (import.meta.env.VITE_FIREBASE_OAUTH_CLIENT_ID as string) || '',
    recaptchaSiteKey: (import.meta.env.VITE_FIREBASE_RECAPTCHA_SITE_KEY as string) || '',
  };
}
