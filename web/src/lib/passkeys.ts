'use client';
import {
  browserSupportsWebAuthn, browserSupportsWebAuthnAutofill, platformAuthenticatorIsAvailable,
  startAuthentication, startRegistration, WebAuthnAbortService,
} from '@simplewebauthn/browser';
import type { PublicKeyCredentialCreationOptionsJSON, PublicKeyCredentialRequestOptionsJSON } from '@simplewebauthn/browser';
import { post } from './api';
import type { User } from './types';

export interface Passkey { id: string; name: string; synced: boolean; createdAt: string; lastUsedAt: string | null }
type Session = { accessToken: string; user?: User };

export const passkeysSupported = () => typeof window !== 'undefined' && browserSupportsWebAuthn();
/** Face ID / Touch ID / empreinte / Windows Hello disponibles sur cet appareil. */
export const deviceUnlockAvailable = () => (passkeysSupported() ? platformAuthenticatorIsAvailable() : Promise.resolve(false));
export const autofillSupported = () => (passkeysSupported() ? browserSupportsWebAuthnAutofill() : Promise.resolve(false));

/** L'utilisateur a fermé la fenêtre du téléphone, ou une autre demande a pris la place : on ne montre aucune erreur. */
export function isCancel(e: unknown) {
  const err = e as { name?: string; code?: string } | null;
  return err?.name === 'NotAllowedError' || err?.name === 'AbortError' || err?.code === 'ERROR_CEREMONY_ABORTED';
}

/**
 * Connexion par passkey. `autofill` : la demande attend en silence que la personne choisisse
 * sa passkey dans les suggestions du champ e-mail (iPhone, Android, Chrome, Safari…).
 */
export async function passkeyLogin(autofill = false): Promise<Session> {
  const { challengeId, options } = await post<{ challengeId: string; options: PublicKeyCredentialRequestOptionsJSON }>('/auth/passkeys/login/options', {}, { auth: false });
  const response = await startAuthentication({ optionsJSON: options, useBrowserAutofill: autofill });
  return post<Session>('/auth/passkeys/login', { challengeId, response }, { auth: false });
}

export async function passkeyRegister(name?: string): Promise<Passkey> {
  const { challengeId, options } = await post<{ challengeId: string; options: PublicKeyCredentialCreationOptionsJSON }>('/auth/passkeys/register/options');
  const response = await startRegistration({ optionsJSON: options });
  return post<Passkey>('/auth/passkeys/register', { challengeId, response, ...(name ? { name } : {}) });
}

export const cancelPasskeyRequest = () => WebAuthnAbortService.cancelCeremony();
