import { ClipboardList, FileText, Info, Map as MapIcon, Megaphone, Mountain, Radio } from 'lucide-react';
import type { ReactNode } from 'react';

import { mountApp } from '@x10/shared/runtime';

import { App } from './App';
import { config } from './app.config';
import './index.css';

const navIcons: Record<string, ReactNode> = {
  '/': <MapIcon />,
  '/desk': <Mountain />,
  '/sheet': <ClipboardList />,
  '/notes': <Radio />,
  '/board': <Megaphone />,
  '/notice': <FileText />,
  '/about': <Info />,
};

mountApp({ ...config, nav: config.nav.map((n) => ({ ...n, icon: navIcons[n.to] })) }, <App />);
