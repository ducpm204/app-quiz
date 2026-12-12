import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import { createApiClient, type TokenStorage } from './client';
import { createQuizApi } from './quiz';
import { createDialogueApi } from './dialogue';
import { API_BASE_URL, API_TIMEOUT_MS } from '@/config/api';

export { API_BASE_URL, API_TIMEOUT_MS } from '@/config/api';
const TOKEN_KEY = 'quiz_zh_token';

const storage: TokenStorage = {
  async get() {
    if (Platform.OS === 'web') {
      return typeof window === 'undefined' ? null : window.sessionStorage.getItem(TOKEN_KEY);
    }
    return SecureStore.getItemAsync(TOKEN_KEY);
  },
  async set(token) {
    if (Platform.OS === 'web') {
      if (typeof window === 'undefined') return;
      if (token === null) window.sessionStorage.removeItem(TOKEN_KEY);
      else window.sessionStorage.setItem(TOKEN_KEY, token);
    } else if (token === null) {
      await SecureStore.deleteItemAsync(TOKEN_KEY);
    } else {
      await SecureStore.setItemAsync(TOKEN_KEY, token);
    }
  },
};

export const api = createApiClient(API_BASE_URL, storage, API_TIMEOUT_MS);
export const quizApi = createQuizApi(api.request);
export const dialogueApi = createDialogueApi(api.request);
export * from './dialogue-types';
export * from './quiz-types';
export { apiErrorMessage } from './errors';
export { ApiError, type User, type Credentials, type Registration, type FieldErrors } from './client';
