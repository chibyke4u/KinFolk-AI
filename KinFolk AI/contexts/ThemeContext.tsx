import React, { createContext, useContext } from 'react';

type Theme = {
  colors: {
    background: string;
    surface: string;
    primary: string;
    accent: string;
    text: string;
    textSecondary: string;
    border: string;
    shadow: string;
  };
  fonts: {
    heading: string;
    body: string;
  };
};

const ThemeContext = createContext<Theme | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const theme: Theme = {
    colors: {
      background: '#F8F1E9',     // Warm sand
      surface: '#FFFFFF',
      primary: '#0A3D2E',        // Deep forest green
      accent: '#F4A38B',         // Soft coral
      text: '#2D2D2D',
      textSecondary: '#666666',
      border: '#E0D6C9',
      shadow: 'rgba(10, 61, 46, 0.15)'
    },
    fonts: {
      heading: 'Recoleta-Bold',
      body: 'Charter'
    }
  };

  return (
    <ThemeContext.Provider value={theme}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used within ThemeProvider');
  return context;
};