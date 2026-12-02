import Keycloak from 'keycloak-js';

const keycloakUrl = (import.meta.env.VITE_KEYCLOAK_URL || 'http://localhost:8181').replace(/\/+$/, '');
const keycloakRealm = import.meta.env.VITE_KEYCLOAK_REALM || 'Mini-Project';
const keycloakClientId = import.meta.env.VITE_KEYCLOAK_CLIENT_ID || 'Back-end';

export const keycloakConfig = {
  url: keycloakUrl,
  realm: keycloakRealm,
  clientId: keycloakClientId,
};

export const keycloak = new Keycloak(keycloakConfig);

let initialization;

export function initializeKeycloak() {
  if (!initialization) {
    initialization = keycloak.init({
      onLoad: 'check-sso',
      pkceMethod: 'S256',
      checkLoginIframe: false,
      enableLogging: import.meta.env.DEV,
    });
  }
  return initialization;
}

export function getKeycloakUser() {
  const claims = keycloak.tokenParsed || {};
  return {
    username: claims.preferred_username || claims.name || claims.given_name || 'Friend',
    email: claims.email || '',
    name: claims.name || claims.given_name || claims.preferred_username || 'Friend',
  };
}

export function startKeycloakLogin() {
  return keycloak.login({ redirectUri: window.location.origin });
}

export function startKeycloakRegistration() {
  return keycloak.register({ redirectUri: window.location.origin });
}

export function endKeycloakSession() {
  return keycloak.logout({ redirectUri: window.location.origin });
}

export async function refreshKeycloakToken(minValidity = 30) {
  if (!keycloak.authenticated) return false;
  return keycloak.updateToken(minValidity);
}

export function keycloakConfigurationHint() {
  return `Keycloak: ${keycloakUrl} · Realm: ${keycloakRealm} · Client: ${keycloakClientId}`;
}
