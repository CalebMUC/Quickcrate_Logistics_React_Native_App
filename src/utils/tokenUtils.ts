/**
 * Quickcrate Express — JWT Token Utilities
 *
 * Decodes the .NET-issued JWT to extract role, userId, expiry etc.
 *
 * The role claim uses the full Microsoft claim URI:
 *   http://schemas.microsoft.com/ws/2008/06/identity/claims/role
 *
 * We also read `user_type` as the canonical role field.
 */

import { jwtDecode } from 'jwt-decode';
import { UserRole } from '@api/types';

// ─── Token Payload Shape (matches .NET backend) ───────────────

export interface TokenPayload {
  /** User GUID */
  sub: string;
  phone_number: string;
  /** Microsoft-style role claim (ClaimTypes.Role) */
  'http://schemas.microsoft.com/ws/2008/06/identity/claims/role'?: UserRole;
  /** Short-form role claim — new Claim("role", ...) */
  role?: UserRole;
  /** Pascal-case custom claim */
  UserType?: UserRole;
  /** Canonical role field */
  user_type?: UserRole;
  email: string;
  jti: string;
  /** Issued at (Unix seconds) */
  iat: number;
  /** Not before (Unix seconds) */
  nbf: number;
  /** Expiry (Unix seconds) */
  exp: number;
  iss: string;
  aud: string;
}

// ─── Helpers ─────────────────────────────────────────────────

/**
 * Safely decode a JWT. Returns null on any error.
 */
export const decodeToken = (token: string): TokenPayload | null => {
  try {
    return jwtDecode<TokenPayload>(token);
  } catch {
    return null;
  }
};

/**
 * Extract the user role from the JWT.
 * Tries all known claim name variants used by the .NET backend.
 */
export const extractRole = (token: string): UserRole | null => {
  const decoded = decodeToken(token);
  if (!decoded) return null;

  const role =
    decoded.user_type ??
    decoded.role ??
    decoded.UserType ??
    decoded['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'] ??
    null;

  if (__DEV__ && !role) {
    // Log full payload so you can see which claim name the backend is using
    console.warn('[tokenUtils] Role claim not found. JWT payload keys:', Object.keys(decoded));
  }

  return role;
};

/**
 * Extract the user ID (`sub` claim) from the JWT.
 */
export const extractUserId = (token: string): string | null => {
  return decodeToken(token)?.sub ?? null;
};

/**
 * Returns true if the token is expired or unparseable.
 */
export const isTokenExpired = (token: string): boolean => {
  const decoded = decodeToken(token);
  if (!decoded) return true;
  const nowSeconds = Math.floor(Date.now() / 1000);
  return decoded.exp < nowSeconds;
};

/**
 * Seconds remaining until the token expires. Returns 0 if already expired.
 */
export const getTokenTTL = (token: string): number => {
  const decoded = decodeToken(token);
  if (!decoded) return 0;
  const nowSeconds = Math.floor(Date.now() / 1000);
  return Math.max(0, decoded.exp - nowSeconds);
};
