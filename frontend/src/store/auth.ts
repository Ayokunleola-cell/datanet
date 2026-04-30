/**
 * Zustand auth store — user session, login, logout
 */
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { authAPI } from "../lib/api";

interface User {
  id: string;
  email: string;
  full_name: string;
  institution?: string;
  bio?: string;
  role: string;
  username?: string;
  avatar_path?: string;
}

interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: any) => Promise<void>;
  logout: () => void;
  fetchMe: () => Promise<void>;
  setUser: (u: User) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isLoading: false,

      login: async (email, password) => {
        set({ isLoading: true });
        try {
          const res = await authAPI.login(email, password);
          const { access_token, user_id, full_name, role } = res.data;
          localStorage.setItem("datanest_token", access_token);
          set({ token: access_token, isLoading: false });
          await get().fetchMe();
        } catch (err) {
          set({ isLoading: false });
          throw err;
        }
      },

      register: async (data) => {
        set({ isLoading: true });
        try {
          const res = await authAPI.register(data);
          const { access_token } = res.data;
          localStorage.setItem("datanest_token", access_token);
          set({ token: access_token, isLoading: false });
          await get().fetchMe();
        } catch (err) {
          set({ isLoading: false });
          throw err;
        }
      },

      logout: () => {
        localStorage.removeItem("datanest_token");
        set({ user: null, token: null });
      },

      fetchMe: async () => {
        try {
          const res = await authAPI.me();
          set({ user: res.data });
        } catch {
          set({ user: null });
        }
      },

      setUser: (u: User) => set({ user: u }),
    }),
    {
      name: "datanest-auth",
      partialize: (s) => ({ token: s.token, user: s.user }),
    }
  )
);
