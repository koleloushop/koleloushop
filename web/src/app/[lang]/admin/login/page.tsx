'use client';
import { Suspense } from 'react';
import { LoginForm } from '@/components/LoginForm';

/** Porte d'entrée de l'administration : réservée à l'équipe, sans en-tête ni navigation de la boutique. */
export default function AdminLoginPage() { return <Suspense fallback={null}><LoginForm audience="admin" /></Suspense>; }
