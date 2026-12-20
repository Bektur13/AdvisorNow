"use client";

import { useSyncExternalStore } from "react";
import type { StudentProfile } from "./types";

// Until we have sign-in and a database, the profile lives in localStorage.
const KEY = "advisornow.profile";
const listeners = new Set<() => void>();

let cachedRaw: string | null = null;
let cachedProfile: StudentProfile | null = null;

function read(): StudentProfile | null {
  const raw = localStorage.getItem(KEY);
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    try {
      cachedProfile = raw ? (JSON.parse(raw) as StudentProfile) : null;
    } catch {
      cachedProfile = null;
    }
  }
  return cachedProfile;
}

export function saveProfile(profile: StudentProfile) {
  localStorage.setItem(KEY, JSON.stringify(profile));
  listeners.forEach((l) => l());
}

export function clearProfile() {
  localStorage.removeItem(KEY);
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

/** Returns undefined during server render, null when no profile is saved. */
export function useProfile(): StudentProfile | null | undefined {
  return useSyncExternalStore(subscribe, read, () => undefined);
}

const COLLEGE_EMAIL = /^[^\s@]+@[^\s@]+\.edu$/i;

export function isCollegeEmail(email: string) {
  return COLLEGE_EMAIL.test(email.trim());
}
