// apps/web/app/globals.css の @theme と同じカラートークン
export const colors = {
  ink900: '#2e3035',
  ink700: '#46484d',
  ink500: '#666d7e',
  ink300: '#a9aebb',
  ink100: '#e6e3da',
  paper0: '#fffdf8',
  paper50: '#fdf9f0',
  paper100: '#f3eddf',
  blue700: '#115c87',
  blue600: '#1878ad',
  blue500: '#3a9fd2',
  blue100: '#def2fb',
  teal600: '#2a9d8a',
  teal500: '#4cbfa9',
  teal100: '#dcf3ee',
  coral600: '#c93b36',
  coral500: '#e34f4a',
  coral100: '#fbe0dc',
  amber500: '#e4ae52',
  amber100: '#faeccb',
  red600: '#e4432d',
  red100: '#fbdcd6',
  green600: '#1fa97a',
  green100: '#d9f3e8',
} as const

export const palette = [colors.blue600, colors.coral500, colors.teal600, colors.amber500, colors.ink300] as const
