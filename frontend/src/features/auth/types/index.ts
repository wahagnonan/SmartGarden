export interface User {
  id: number;
  email: string;
  username: string;
  is_staff?: boolean;
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}