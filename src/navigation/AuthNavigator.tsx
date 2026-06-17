/**
 * Auth Navigator — unauthenticated flow
 * Screens: Login → Register (Merchant | Driver) → VerifyPhone → ForgotPassword → ResetPassword
 */

import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { AuthStackParamList } from './types';
import { LoginScreen } from '@features/auth/screens/LoginScreen';
import { RegisterScreen } from '@features/auth/screens/RegisterScreen';
import { RegisterMerchantScreen } from '@features/auth/screens/RegisterMerchantScreen';
import { RegisterDriverScreen } from '@features/auth/screens/RegisterDriverScreen';
import { VerifyPhoneScreen } from '@features/auth/screens/VerifyPhoneScreen';
import { ForgotPasswordScreen } from '@features/auth/screens/ForgotPasswordScreen';
import { ResetPasswordScreen } from '@features/auth/screens/ResetPasswordScreen';

const Stack = createNativeStackNavigator<AuthStackParamList>();

export const AuthNavigator: React.FC = () => (
  <Stack.Navigator
    screenOptions={{
      headerShown: false,
      animation: 'slide_from_right',
    }}
  >
    <Stack.Screen name="Login" component={LoginScreen} />
    <Stack.Screen name="Register" component={RegisterScreen} />
    <Stack.Screen name="RegisterMerchant" component={RegisterMerchantScreen} />
    <Stack.Screen name="RegisterDriver" component={RegisterDriverScreen} />
    <Stack.Screen name="VerifyPhone" component={VerifyPhoneScreen} />
    <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
    <Stack.Screen name="ResetPassword" component={ResetPasswordScreen} />
  </Stack.Navigator>
);
