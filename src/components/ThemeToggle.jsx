import { useTranslation } from 'react-i18next';
import { useTheme } from '../utils/theme';
import { MoonIcon, SunIcon } from './Icons';

/** Sun/moon button for the public navbar and the portal top bars (pattern from the EU Jobs app). */
export default function ThemeToggle({ className = 'pt-iconbtn', size = 18 }) {
  const { t } = useTranslation();
  const { theme, toggle } = useTheme();
  const dark = theme === 'dark';
  const label = t(dark ? 'shell.themeLight' : 'shell.themeDark');
  return (
    <button type="button" className={className} aria-label={label} title={label} onClick={toggle}>
      {dark ? <SunIcon size={size} /> : <MoonIcon size={size} />}
    </button>
  );
}
