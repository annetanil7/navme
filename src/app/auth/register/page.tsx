'use client';

import { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { UserPlus, Mail, Lock, User, ArrowLeft } from 'lucide-react';
import { GlassButton } from '@/components/GlassButton';
import { GlassInput } from '@/components/GlassInput';
import { GlassCard } from '@/components/GlassCard';

export default function RegisterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsLoading(true);
    setMessage('Connecting to NavWays neural network...');

    // Simulate API delay
    await new Promise(r => setTimeout(r, 1000));

    const response = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password }),
    });

    const data = await response.json();
    setIsLoading(false);

    if (!response.ok) {
      setMessage(data.error ?? 'Registration failed. Please verify your details.');
      return;
    }

    setMessage(`Welcome to the fold, ${data.user.name}. Account initialized.`);
  }

  return (
    <main className="min-h-screen bg-white relative flex items-center justify-center p-6 overflow-hidden">
      {/* Background Decor */}
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none">
        <div className="absolute top-[-10%] left-[-5%] w-[40%] h-[40%] bg-primary/5 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-5%] w-[40%] h-[40%] bg-secondary-soft/5 rounded-full blur-[120px]" />
      </div>

      <div className="w-full max-w-xl relative z-10">
        <Link href="/" className="inline-flex items-center gap-2 text-muted hover:text-olive mb-12 group transition-colors">
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          <span className="text-sm font-bold uppercase tracking-widest">Back to Oasis</span>
        </Link>

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        >
          <GlassCard className="p-12 !bg-white/40 border-glass-border shadow-2xl">
            <div className="mb-10 text-center">
              <span className="w-12 h-12 rounded-2xl bg-primary flex items-center justify-center text-white text-xl font-bold mx-auto mb-6 shadow-lg shadow-primary/20">
                N
              </span>
              <h1 className="text-4xl font-bold text-main tracking-tight mb-3">Join NavWays</h1>
              <p className="text-muted font-medium">Create your gateway to immersive navigation</p>
            </div>

            <form onSubmit={onSubmit} className="space-y-6">
              <GlassInput
                type="text"
                label="Full Name"
                placeholder="John Doe"
                icon={<User className="w-4 h-4" />}
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />

              <GlassInput
                type="email"
                label="Identity"
                placeholder="john@example.com"
                icon={<Mail className="w-4 h-4" />}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />

              <GlassInput
                type="password"
                label="Credential"
                placeholder="••••••••"
                icon={<Lock className="w-4 h-4" />}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />

              <div className="pt-4">
                <GlassButton
                  type="submit"
                  variant="primary"
                  size="lg"
                  className="w-full justify-center"
                  icon={isLoading ? undefined : UserPlus}
                >
                  {isLoading ? 'Initializing...' : 'Create Account'}
                </GlassButton>
              </div>
            </form>

            <div className="mt-10 pt-8 border-t border-glass-border">
              {message && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`p-4 rounded-xl text-sm font-medium mb-6 ${
                    message.includes('failed') 
                      ? 'bg-red-50 text-red-600 border border-red-100' 
                      : 'bg-sage text-primary border border-primary/10'
                  }`}
                >
                  {message}
                </motion.div>
              )}

              <div className="text-center">
                <p className="text-muted text-sm font-medium">
                  Already a member?{' '}
                  <Link href="/auth/login" className="text-olive hover:underline font-bold decoration-2 underline-offset-4">
                    Sign In to Portal
                  </Link>
                </p>
              </div>
            </div>
          </GlassCard>
        </motion.div>

        <p className="text-center text-[10px] uppercase tracking-[0.3em] font-bold text-muted mt-12 opacity-50">
          Secure Registration Matrix
        </p>
      </div>
    </main>
  );
}
