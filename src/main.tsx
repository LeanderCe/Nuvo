import React from 'react';
import { createRoot } from 'react-dom/client';
import { Crash } from './ui/Crash';
import './fonts.css';
import './styles.css';
import { App } from './App';

createRoot(document.getElementById('root')!).render(<Crash><App /></Crash>);
