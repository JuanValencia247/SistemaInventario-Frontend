import { createContext, useState, useCallback } from "react";

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = sessionStorage.getItem("inladec_user");
    return saved ? JSON.parse(saved) : null;
  });

  const login = useCallback(async (credentials) => {
    try {
      const res = await fetch(
        `${import.meta.env.VITE_APP_API_URL}/auth/login`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(credentials),
        },
      );

      const data = await res.json();

      if (!res.ok) return { success: false, error: data.message };
      localStorage.setItem("inladec_token", data.token);
      sessionStorage.setItem("inladec_user", JSON.stringify(data.usuario));
      setUser(data.usuario);
      return { success: true, user: data.usuario };
    } catch (err) {
      console.log(err);

      return { success: false, error: "Error de conexión con el servidor" };
    }
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    localStorage.removeItem("inladec_token");
    sessionStorage.removeItem("inladec_user");
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, login, logout, isAuthenticated: !!user }}
    >
      {children}
    </AuthContext.Provider>
  );
}
