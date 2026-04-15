'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  AlertTriangle, 
  LogOut, 
  ShieldAlert, 
  MapPin, 
  ArrowLeft,
  ChevronRight,
  Activity,
  Zap
} from 'lucide-react';
import Link from 'next/link';
import { GlassCard } from '@/components/GlassCard';
import { GlassButton } from '@/components/GlassButton';

type EmergencyItem = {
  id: string;
  type: string;
  severity: string;
  description?: string | null;
};

type ExitItem = {
  id: string;
  name: string;
  floor: { name: string; building: { name: string } };
};

export default function EmergencyPage() {
  const [emergencies, setEmergencies] = useState<EmergencyItem[]>([]);
  const [exits, setExits] = useState<ExitItem[]>([]);
  const [message, setMessage] = useState('Critical safety monitoring active');
  const [isLoading, setIsLoading] = useState(false);

  async function fetchData() {
    try {
      const response = await fetch('/api/emergency');
      const data = await response.json();
      if (!response.ok) {
        setMessage(data.error ?? 'Safety matrix synchronization failed');
        return;
      }
      setEmergencies(data.emergencies ?? []);
      setExits(data.exits ?? []);
    } catch (err) {
      setMessage('Network failure in safety protocol');
    }
  }

  async function triggerEmergency() {
    setIsLoading(true);
    setMessage('Initiating emergency broadcast protocol...');

    try {
      const buildingsResponse = await fetch('/api/buildings');
      const buildingData = await buildingsResponse.json();
      const firstBuilding = buildingData.buildings?.[0];

      if (!firstBuilding) {
        setMessage('Critical Error: No architectural nodes found for evacuation.');
        setIsLoading(false);
        return;
      }

      const response = await fetch('/api/emergency', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          buildingId: firstBuilding.id,
          type: 'FIRE',
          severity: 'CRITICAL',
          description: 'Autonomous safety simulation triggered.',
        }),
      });

      const data = await response.json();
      setIsLoading(false);
      if (!response.ok) {
        setMessage(data.error ?? 'Broadcast failed to propagate');
        return;
      }

      setMessage('Emergency event propagated. Calculating safe vectors.');
      await fetchData();
    } catch (err) {
      setMessage('Hardware interrupt during protocol');
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void (async () => {
      await fetchData();
    })();
  }, []);

  return (
    <main className="min-h-screen bg-white pb-32">
       {/* Header */}
       <header className="pt-32 pb-16">
          <div className="container-wide px-6">
            <Link href="/about-nav" className="inline-flex items-center gap-2 text-muted hover:text-olive mb-12 group transition-colors">
              <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
              <span className="text-[10px] font-bold uppercase tracking-[0.3em]">About Nav</span>
            </Link>
            
            <motion.div
               initial={{ opacity: 0, y: 20 }}
               animate={{ opacity: 1, y: 0 }}
               transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            >
              <div className="flex items-center gap-3 mb-6">
                 <ShieldAlert className="w-5 h-5 text-red-600" />
                 <span className="text-[10px] font-bold text-red-600 uppercase tracking-[0.3em]">Safety Protocol v8.0</span>
              </div>
              <h1 className="text-5xl font-bold text-main tracking-tight mb-4">Emergency Engine</h1>
              <p className="text-muted font-medium text-lg max-w-2xl">
                 Real-time threat detection and autonomous evacuation routing. 
                 Prioritizing human safety through neural pathfinding.
              </p>
            </motion.div>
          </div>
       </header>

       <div className="container-wide px-6 space-y-12">
          {/* Main Status Panel */}
          <GlassCard className={`p-10 border-2 transition-colors duration-500 ${emergencies.length > 0 ? 'border-red-500/30' : 'border-primary/10'}`}>
            <div className="flex flex-col md:flex-row items-center justify-between gap-10">
              <div className="flex items-center gap-8">
                <div className={`w-20 h-20 rounded-3xl flex items-center justify-center transition-all ${emergencies.length > 0 ? 'bg-red-500 text-white shadow-lg shadow-red-500/20' : 'bg-sage text-primary'}`}>
                  {emergencies.length > 0 ? <ShieldAlert className="w-10 h-10" /> : <Activity className="w-10 h-10" />}
                </div>
                <div>
                  <h2 className="text-3xl font-bold text-main mb-2">Systems Status</h2>
                  <p className="text-muted font-medium flex items-center gap-2">
                    <Zap className={`w-4 h-4 ${emergencies.length > 0 ? 'text-red-500 animate-pulse' : 'text-primary'}`} />
                    {message}
                  </p>
                </div>
              </div>
              <GlassButton 
                variant="primary" 
                size="lg" 
                className={`!px-12 ${emergencies.length > 0 ? '!bg-red-600 !shadow-red-600/20' : ''}`}
                onClick={triggerEmergency}
                isLoading={isLoading}
              >
                {isLoading ? 'Propagating...' : (emergencies.length > 0 ? 'Acknowledge Threat' : 'Force Protocol')}
              </GlassButton>
            </div>
          </GlassCard>

          <div className="grid lg:grid-cols-12 gap-12">
            {/* Active Threats */}
            <div className="lg:col-span-5 space-y-8">
                <div className="flex items-center justify-between">
                    <h2 className="text-2xl font-bold text-main tracking-tight">System Events</h2>
                    <span className="px-2 py-0.5 bg-red-500/10 text-red-600 text-[9px] font-bold uppercase tracking-widest rounded-full">Live Feed</span>
                </div>
                
                <div className="space-y-4">
                  <AnimatePresence mode="popLayout">
                    {emergencies.length === 0 ? (
                      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                        <div className="p-12 text-center border-2 border-dashed border-glass-border rounded-3xl">
                            <p className="text-muted font-medium">No active thermal or structural threats detected.</p>
                        </div>
                      </motion.div>
                    ) : (
                      emergencies.map((emergency, i) => (
                        <motion.div
                          key={emergency.id}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: i * 0.1 }}
                        >
                          <GlassCard className="!p-6 !bg-red-50/10 border-red-500/20">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-4">
                                <AlertTriangle className="w-6 h-6 text-red-600" />
                                <div>
                                  <h4 className="font-bold text-main">{emergency.type}</h4>
                                  <p className="text-xs font-medium text-muted">{emergency.description}</p>
                                </div>
                              </div>
                              <span className="text-[10px] font-bold text-red-600 uppercase tracking-widest px-2 py-1 bg-red-600/10 rounded-lg">
                                 {emergency.severity}
                              </span>
                            </div>
                          </GlassCard>
                        </motion.div>
                      ))
                    )}
                  </AnimatePresence>
                </div>
            </div>

            {/* Safety Exits */}
            <div className="lg:col-span-7 space-y-8">
                <div className="flex items-center justify-between">
                    <h2 className="text-2xl font-bold text-main tracking-tight">Available Vector Exits</h2>
                    <span className="px-2 py-0.5 bg-primary/10 text-primary text-[9px] font-bold uppercase tracking-widest rounded-full">Calibrated</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {exits.map((exit, i) => (
                      <motion.div
                        key={exit.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.05 }}
                      >
                        <GlassCard className="!p-6 h-full group hover:border-primary/20">
                           <div className="w-10 h-10 rounded-xl bg-sage flex items-center justify-center text-primary mb-6 transition-transform group-hover:scale-110">
                              <LogOut className="w-5 h-5" />
                           </div>
                           <h4 className="font-bold text-main mb-2">{exit.name}</h4>
                           <div className="flex items-center gap-2 mb-4">
                              <MapPin className="w-3 h-3 text-muted" />
                              <span className="text-[10px] font-bold text-muted uppercase tracking-widest">
                                 {exit.floor.building.name} • {exit.floor.name}
                              </span>
                           </div>
                           <div className="flex items-center gap-2 text-primary text-[10px] font-bold uppercase tracking-widest opacity-0 group-hover:opacity-100 transition-opacity">
                              Direct Navigation <ChevronRight className="w-3 h-3" />
                           </div>
                        </GlassCard>
                      </motion.div>
                    ))}
                </div>
            </div>
          </div>
       </div>
    </main>
  );
}
