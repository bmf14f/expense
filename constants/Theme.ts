export const lightTheme = {
  background: 'hsl(70.91, 21.57%, 90%)',
  foreground: 'hsl(0, 0%, 8.24%)',
  primary: 'hsl(165.65, 26.44%, 65.88%)',
  secondary: 'hsl(0, 0%, 8.24%)',
  card: 'hsl(180, 6.6667%, 97.0588%)',
  border: 'hsl(35, 10.53%, 77.65%)',
  accent: 'hsl(292.13, 48.03%, 75.1%)',
  radius: 0.875,
  sidebarBackground: 'hsl(180, 6.6667%, 97.0588%)',
  sidebarPrimary: 'hsl(203.7736, 87.6033%, 52.5490%)',
  sidebarAccent: 'hsl(180, 6.6667%, 95%)',
};

export const darkTheme = {
  background: 'hsl(0, 0%, 0%)',
  foreground: 'hsl(200, 6.6667%, 91.1765%)',
  primary: 'hsl(203.7736, 87.6033%, 52.5490%)',
  secondary: 'hsl(195.0000, 15.3846%, 94.9020%)',
  card: 'hsl(228, 9.8039%, 10%)',
  border: 'hsl(210, 5.2632%, 14.9020%)',
  accent: 'hsl(205.7143, 70%, 7.8431%)',
  radius: 1.3,
  sidebarBackground: 'hsl(228, 9.8039%, 10%)',
  sidebarPrimary: 'hsl(203.7736, 87.6033%, 52.5490%)',
  sidebarAccent: 'hsl(228, 9.8039%, 12%)',
};

export const typography = {
  sans: 'Inter, -apple-system, BlinkMacSystemFont, system-ui, sans-serif',
  serif: 'Source Serif Pro, Georgia, serif',
  mono: 'IBM Plex Mono, Menlo, Monaco, monospace',
};

export const chartColors = [
  'hsl(203.8863, 88.2845%, 53.1373%)',
  'hsl(159.7826, 100%, 36.0784%)',
  'hsl(42.0290, 92.8251%, 56.2745%)',
  'hsl(147.1429, 78.5047%, 41.9608%)',
  'hsl(341.4894, 75.2000%, 50.9804%)',
];

export type Theme = typeof lightTheme;
