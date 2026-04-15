"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Mic, Headphones, ArrowLeft, Send, Sparkles, MessageSquare } from "lucide-react";
import Link from "next/link";
import { VoiceWaveform } from "@/components/voice/voice-waveform";
import { GlassButton } from "@/components/GlassButton";
import { GlassInput } from "@/components/GlassInput";
import { GlassCard } from "@/components/GlassCard";

export default function VoiceAssistantPage() {
  const [command, setCommand] = useState("Navigate towards the AI Research Annex");
  const [listening, setListening] = useState(false);
  const [result, setResult] = useState("Sonic assistant standing by for instruction.");

  async function processCommand() {
    setListening(true);
    setResult("Decrypting sonic frequencies...");

    // Simulate network latency
    await new Promise(r => setTimeout(r, 1200));

    const response = await fetch("/api/voice", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: "demo-user", command }),
    });

    const data = await response.json();

    if (!response.ok) {
      setResult(data.error ?? "Failed to reconcile voice pattern.");
      setListening(false);
      return;
    }

    setResult(
      `Intent identified: ${data.intent.toUpperCase()}. Optimal vector established for ${data.destination ?? "unmapped location"}.`
    );
    setListening(false);
  }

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
                 <div className="w-1.5 h-6 bg-primary rounded-full" />
                 <span className="text-[10px] font-bold text-olive uppercase tracking-[0.3em]">Neural Interface</span>
              </div>
              <h1 className="text-5xl font-bold text-main tracking-tight mb-4">Voice Synthesis</h1>
              <p className="text-muted font-medium text-lg max-w-2xl">
                 Hands-free spatial orchestration through natural language. 
                 Communicate with NavWays via encrypted voice packets.
              </p>
            </motion.div>
          </div>
       </header>

       <div className="container-wide px-6 grid grid-cols-1 lg:grid-cols-12 gap-12">
          {/* Interaction Column */}
          <div className="lg:col-span-4 space-y-6">
             <GlassCard className="p-8">
                <h3 className="text-sm font-bold text-main uppercase tracking-widest mb-6 flex items-center gap-2">
                   <MessageSquare className="w-4 h-4 text-primary" />
                   Input Buffer
                </h3>
                <div className="space-y-6">
                   <GlassInput
                    placeholder="Speak or type your destination..."
                    value={command}
                    onChange={(e) => setCommand(e.target.value)}
                    icon={<Mic className="w-4 h-4" />}
                   />
                   <GlassButton 
                    variant="primary" 
                    className="w-full justify-center" 
                    onClick={processCommand}
                    isLoading={listening}
                    icon={Send}
                   >
                     {listening ? 'Processing...' : 'Engage Sonic Mode'}
                   </GlassButton>
                </div>
             </GlassCard>

             <AnimatePresence>
                {result && (
                  <motion.div
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    className="p-6 bg-sage border border-primary/10 rounded-2xl flex items-start gap-4"
                  >
                    <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-primary shadow-sm flex-shrink-0">
                       <Sparkles className="w-4 h-4" />
                    </div>
                    <div>
                       <span className="text-[9px] font-bold text-olive uppercase tracking-widest block mb-1">AI Response Matrix</span>
                       <p className="text-sm font-bold text-main leading-snug">{result}</p>
                    </div>
                  </motion.div>
                )}
             </AnimatePresence>
          </div>

          {/* Visualization Column */}
          <div className="lg:col-span-8 flex flex-col gap-6">
             <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.8, delay: 0.2 }}
             >
                <VoiceWaveform active={listening} />
             </motion.div>

             <div className="grid grid-cols-2 gap-4">
                 <GlassCard className="!p-6 flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-sage flex items-center justify-center text-primary">
                       <Headphones className="w-5 h-5" />
                    </div>
                    <div>
                       <p className="text-[10px] font-bold text-muted uppercase tracking-widest mb-1">Feedback</p>
                       <p className="text-xs font-bold text-main">Sonic Isolation Active</p>
                    </div>
                 </GlassCard>
                 <GlassCard className="!p-6 flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-sage flex items-center justify-center text-primary">
                       <Sparkles className="w-5 h-5" />
                    </div>
                    <div>
                       <p className="text-[10px] font-bold text-muted uppercase tracking-widest mb-1">Model</p>
                       <p className="text-xs font-bold text-main">Neural-Core v2.5</p>
                    </div>
                 </GlassCard>
             </div>
          </div>
       </div>
    </main>
  );
}
