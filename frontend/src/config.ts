import { Platform } from 'react-native';

/**
 * Backend address. Set EXPO_PUBLIC_API_URL in .env (see .env.example) when the phone is a real device
 * (use your computer's LAN address, e.g. http://192.168.1.20:8080). Defaults: web and iOS simulator use
 * localhost; the Android emulator reaches the host computer through 10.0.2.2.
 */
const fallback = Platform.OS === 'android' ? 'http://10.0.2.2:8080' : 'http://localhost:8080';

export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? fallback).replace(/\/+$/, '');

/** PUB-04: who to contact for a password reset (your answer of 30 Nov; change it here). */
export const SUPPORT_CONTACT = "the wORGit System Administrator's office";
