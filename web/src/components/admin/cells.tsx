'use client';
import type { ReactNode } from 'react';
import { Icon } from '../Icon';

/** Pastille actif / inactif. */
export const ActiveBadge = ({ on, yes, no }: { on: unknown; yes: string; no: string }): ReactNode => (on ? <span className="badge badge-ok"><Icon name="check" size={11} stroke={3} />{yes}</span> : <span className="badge">{no}</span>);

/** Pastille de couleur. */
export const Dot = ({ color }: { color?: unknown }): ReactNode => <span style={{ display: 'inline-block', width: 18, height: 18, borderRadius: 6, verticalAlign: 'middle', background: String(color || 'transparent'), border: '1px solid var(--border)' }} />;
