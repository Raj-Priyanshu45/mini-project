import { keycloak, refreshKeycloakToken } from './keycloak.js';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');
const CHAT_ENDPOINT = `${API_BASE_URL}/api/public/chat`;
const VOICE_ENDPOINT = `${API_BASE_URL}/api/chat/voice`;
export const MAX_MESSAGE_LENGTH = 2000;
export const MAX_AUDIO_FILE_SIZE = 10 * 1024 * 1024;

const ALLOWED_AUDIO_EXTENSIONS = new Set(['wav', 'mp3', 'flac', 'ogg', 'webm', 'm4a']);

function readErrorMessage(payload, status) {
  const backendMessage = payload?.message || payload?.detail || payload?.error;

  if (status === 401 || status === 403) {
    return 'The public chat route is being blocked. Check that /api/public/** is permitted in your Spring Security configuration.';
  }
  if (status === 404) {
    return 'The chat endpoint was not found. Confirm that the backend exposes POST /api/public/chat.';
  }
  if (status === 413) {
    return 'That message is too large for the server to process. Try shortening it.';
  }
  if (status === 429) {
    return 'There are too many requests right now. Take a breath and try again shortly.';
  }
  if (status >= 500) {
    return backendMessage || 'Virtual-Sathi could not get a response from the AI service. Please try again.';
  }

  return backendMessage || `The request could not be completed (HTTP ${status}).`;
}

function readVoiceErrorMessage(payload, status) {
  const backendMessage = payload?.message || payload?.detail || payload?.error;

  if (status === 401 || status === 403) {
    return 'Your sign-in could not be verified. Sign in again, then retry the voice message.';
  }
  if (status === 404) {
    return 'The voice endpoint was not found. Confirm that the backend exposes POST /api/chat/voice.';
  }
  if (status === 413) {
    return 'This recording is larger than the server limit of 10 MB.';
  }
  if (status === 415) {
    return 'This audio format is not supported. Use WAV, MP3, FLAC, OGG, WebM or M4A.';
  }
  if (status >= 500) {
    return backendMessage || 'Virtual-Sathi could not process this audio. Please try again.';
  }

  return backendMessage || `The voice message could not be sent (HTTP ${status}).`;
}

/**
 * Calls the public, stateless Spring endpoint.
 * Request:  { message: string }
 * Response: { reply: string }
 */
export async function sendChatMessage(message, { signal } = {}) {
  const cleanMessage = String(message ?? '').trim();

  if (!cleanMessage) {
    throw new Error('Write a message before sending.');
  }
  if (cleanMessage.length > MAX_MESSAGE_LENGTH) {
    throw new Error(`Please keep your message under ${MAX_MESSAGE_LENGTH.toLocaleString()} characters.`);
  }

  let response;
  try {
    response = await fetch(CHAT_ENDPOINT, {
      method: 'POST',
      credentials: 'include',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ message: cleanMessage }),
      signal,
    });
  } catch (error) {
    if (error?.name === 'AbortError') throw error;
    throw new Error('Could not reach Virtual-Sathi. Check that your Spring Boot backend is running.');
  }

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(readErrorMessage(payload, response.status));
  }

  if (typeof payload?.reply !== 'string' || !payload.reply.trim()) {
    throw new Error('The backend response did not contain a readable "reply" value.');
  }

  return payload.reply.trim();
}

/**
 * Sends a recorded audio file to the authenticated voice endpoint.
 * Request: multipart/form-data with the file field named exactly "file".
 * Response: { transcript, reply, emotion }
 */
export async function sendVoiceMessage(file, { signal } = {}) {
  if (!file) throw new Error('Record a voice message before sending.');

  const extension = file.name?.split('.').pop()?.toLowerCase();
  if (!ALLOWED_AUDIO_EXTENSIONS.has(extension)) {
    throw new Error('Use an audio file in WAV, MP3, FLAC, OGG, WebM or M4A format.');
  }
  if (file.size <= 0) {
    throw new Error('The selected audio file is empty. Choose another file.');
  }
  if (file.size > MAX_AUDIO_FILE_SIZE) {
    throw new Error('Voice recordings must be 10 MB or smaller.');
  }

  try {
    await refreshKeycloakToken(30);
  } catch {
    throw new Error('Your sign-in session could not be refreshed. Sign in again, then retry.');
  }

  if (!keycloak.authenticated || !keycloak.token) {
    throw new Error('Sign in to Virtual-Sathi before sending a voice message.');
  }

  const formData = new FormData();
  formData.append('file', file, file.name);

  let response;
  try {
    response = await fetch(VOICE_ENDPOINT, {
      method: 'POST',
      credentials: 'include',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${keycloak.token}`,
      },
      body: formData,
      signal,
    });
  } catch (error) {
    if (error?.name === 'AbortError') throw error;
    throw new Error('Could not reach the voice endpoint. Check that your Spring Boot backend is running.');
  }

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(readVoiceErrorMessage(payload, response.status));
  }

  if (typeof payload?.reply !== 'string' || !payload.reply.trim()) {
    throw new Error('The voice endpoint did not return a readable "reply" value.');
  }
  if (typeof payload?.transcript !== 'string' || !payload.transcript.trim()) {
    throw new Error('The audio was processed, but the backend did not return a transcript.');
  }

  return {
    transcript: payload.transcript.trim(),
    reply: payload.reply.trim(),
    emotion: typeof payload.emotion === 'string' ? payload.emotion : '',
  };
}
