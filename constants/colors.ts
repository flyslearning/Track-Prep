const Colors = {
  // --- 1. Brand Identity (Royal & Professional) ---
  primary: '#4F46E5',            // Indigo (Highly visible on white)
  primaryLight: '#EEF2FF',       // Soft wash for active backgrounds
  primaryDark: '#3730A3',
  primaryGlow: 'rgba(79, 70, 229, 0.12)',
  
  accent: '#F43F5E',             // Rose (Beautiful contrast with Indigo)
  accentLight: '#FFF1F2',
  accentGlow: 'rgba(244, 63, 94, 0.1)',
  
  secondary: '#10B981',          // Emerald Green
  secondaryLight: '#ECFDF5',

  // --- 2. Surface & Background (Crisp & Clean) ---
  background: '#F8FAFC',         // Super clean slate white
  backgroundCard: '#FFFFFF',     // Pure white for cards
  backgroundElevated: '#FFFFFF',
  
  surface: '#FFFFFF',
  surfaceSecondary: '#CBD5E1',   // Light grey for input fields
  surfaceTertiary: '#94A3B8',
  surfaceFourth: '#F1F5F9',


  // --- 3. Navigation & Menu (High Visibility) ---
  navBackground: '#FFFFFF',
  navBorder: '#CBD5E1',          // Proper separation from content
  navTextActive: '#4F46E5',
  navTextInactive: '#64748B',    // Slate grey for better readability

  // --- 4. Typography (Deep Contrast) ---
  text: '#0F172A',               // Slate-900 (Looks black but softer)
  textSecondary: '#475569',      // Slate-600
  textTertiary: '#94A3B8',       // Slate-400
  
  // --- 5. Ring & Progress Elements (Perfect Visibility) ---
  ringPrimary: '#4F46E5',        // The active progress line
  ringBackground: '#94A3B8',     // The track behind the ring
  ringText: '#0F172A',           // Percentage number in center
  ringSuccess: '#10B981',        // Green ring for completion
  
  // --- 6. Status & Feedback ---
  border: '#E2E8F0',             
  borderLight: '#F1F5F9',
  success: '#10B981',
  successLight: '#DCFCE7',
  warning: '#F59E0B',
  warningLight: '#FEF3C7',
  danger: '#EF4444',
  dangerLight: '#FEE2E2',

  // --- 7. Shadows & Gradients (Premium Depth) ---
  // Ye shadows components ko background se "uthate" hain
  cardShadow: 'rgba(0, 0, 0, 0.05) 0px 1px 3px 0px, rgba(0, 0, 0, 0.05) 0px 20px 25px -5px',
  overlay: 'rgba(15, 23, 42, 0.6)',

  gradient1: '#4F46E5',
  gradient2: '#7C3AED',          // Violet
  gradient3: '#DB2777',          // Pink
  gradient4: '#059669',          // Emerald
  gradient5: '#0891B2',          // Cyan

  // --- 8. Theme Compatibility ---
  light: {
    text: '#0F172A',
    background: '#F8FAFC',
    tint: '#4F46E5',
    tabIconDefault: '#64748B',
    tabIconSelected: '#4F46E5',
    ringPrimary: '#4F46E5',
    ringBackground: '#94A3B8',
    border: '#E2E8F0',
  },
};

export default Colors;