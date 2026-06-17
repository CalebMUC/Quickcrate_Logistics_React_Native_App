/**
 * Quickcrate Express — Auth API Service
 * Wraps all /auth endpoints with typed request/response.
 */

import { apiClient } from './client';
import { API_ENDPOINTS } from './endpoints';
import { AuthResponse } from './types';

export interface LoginPayload {
  phoneNumber: string;
  password: string;
}

export interface RegisterMerchantPayload {
  fullName: string;
  phoneNumber: string;
  email: string;
  password: string;
  businessName: string;
}

export interface RegisterDriverPayload {
  fullName: string;
  phoneNumber: string;
  email: string;
  password: string;
  vehicleType: string;
}

export interface VerifyPhonePayload {
  phoneNumber: string;
  verificationCode: string;
}

export interface RequestPasswordResetPayload {
  phoneNumber: string;
}

export interface ResetPasswordPayload {
  phoneNumber: string;
  code: string;
  newPassword: string;
}

export const authService = {
  login: (data: LoginPayload) =>
    apiClient.post<AuthResponse>(API_ENDPOINTS.AUTH.LOGIN, data),

  getMe: () =>
    apiClient.get<UserProfile>(API_ENDPOINTS.AUTH.ME),

  registerMerchant: (data: RegisterMerchantPayload) =>
    apiClient.post<AuthResponse>(API_ENDPOINTS.AUTH.REGISTER_MERCHANT, data),

  registerDriver: (data: RegisterDriverPayload) =>
    apiClient.post<AuthResponse>(API_ENDPOINTS.AUTH.REGISTER_DRIVER, data),

  verifyPhone: (data: VerifyPhonePayload) =>
    apiClient.post<AuthResponse>(API_ENDPOINTS.AUTH.VERIFY_PHONE, data),

  requestPasswordReset: (data: RequestPasswordResetPayload) =>
    apiClient.post<{ message: string }>(
      API_ENDPOINTS.AUTH.REQUEST_PASSWORD_RESET,
      data,
    ),

  resetPassword: (data: ResetPasswordPayload) =>
    apiClient.post<{ message: string }>(
      API_ENDPOINTS.AUTH.RESET_PASSWORD,
      data,
    ),
};
