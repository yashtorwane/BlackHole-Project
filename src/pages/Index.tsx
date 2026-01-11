import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Shield, Zap, Sparkles, ArrowRight, Infinity, Lock, Brain } from "lucide-react";

const Index = () => {
  const navigate = useNavigate();

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        navigate("/dashboard");
      }
    });
  }, [navigate]);

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      {/* Background effects */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-96 h-96 rounded-full bg-primary/20 blur-3xl animate-pulse-slow" />
        <div className="absolute top-1/3 -left-40 w-80 h-80 rounded-full bg-accent/10 blur-3xl animate-pulse-slow" />
        <div className="absolute -bottom-40 right-1/4 w-96 h-96 rounded-full bg-primary/10 blur-3xl" />
      </div>

      {/* Header */}
      <header className="relative z-10 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-primary/20 aspect-square rounded-full size-10 flex items-center justify-center border border-primary/30">
              <Infinity className="w-5 h-5 text-primary" />
            </div>
            <div className="flex flex-col">
              <span className="text-xl font-bold text-gradient">BlackHole</span>
              <span className="text-[10px] text-muted-foreground uppercase tracking-widest"></span>
            </div>
          </div>
          <Button onClick={() => navigate("/auth")} variant="outline" className="gap-2 border-border hover:border-primary/50">
            Sign In
            <ArrowRight className="w-4 h-4" />
          </Button>
        </div>
      </header>

      {/* Hero Section */}
      <main className="relative z-10 px-6 pt-20 pb-32">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/30 text-primary text-sm font-medium mb-8 animate-fade-in">
            <Brain className="w-4 h-4" />
            AI-Powered Shraded Vault
          </div>

          <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold tracking-tight mb-6 animate-fade-in" style={{ animationDelay: "0.1s" }}>
            Your files,{" "}
            <span className="text-gradient">encrypted</span>{" "}
            forever
          </h1>

          <p className="text-xl text-muted-foreground max-w-2xl mx-auto mb-10 animate-fade-in" style={{ animationDelay: "0.2s" }}>
            BlackHole uses AI for semantic search, automatic deduplication to save space, and secure sharding for maximum protection.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 animate-fade-in" style={{ animationDelay: "0.3s" }}>
            <Button
              onClick={() => navigate("/auth")}
              size="lg"
              className="primary-gradient text-primary-foreground h-12 px-8 text-lg glow-primary hover:-translate-y-1 transition-all"
            >
              Get Started Free
              <ArrowRight className="w-5 h-5 ml-2" />
            </Button>
          </div>
        </div>

        {/* Features */}
        <div className="max-w-5xl mx-auto mt-24 grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              icon: Sparkles,
              title: "Semantic Search",
              description: "Find files using natural language like 'wedding photos from beach'",
            },
            {
              icon: Shield,
              title: "Deduplication",
              description: "SHA-256 hashing ensures no duplicate files waste your storage",
            },
            {
              icon: Lock,
              title: "Secure Sharding",
              description: "Files are split into 4 encrypted shards for maximum security",
            },
          ].map((feature, index) => (
            <div
              key={feature.title}
              className="glass-card p-6 rounded-xl text-center animate-fade-in hover:border-primary/30 transition-all"
              style={{ animationDelay: `${0.4 + index * 0.1}s` }}
            >
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
                <feature.icon className="w-6 h-6 text-primary" />
              </div>
              <h3 className="font-semibold text-lg mb-2">{feature.title}</h3>
              <p className="text-sm text-muted-foreground">{feature.description}</p>
            </div>
          ))}
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-border py-6 px-6">
        <div className="max-w-7xl mx-auto text-center text-sm text-muted-foreground">
          © 2025 BlackHole. Shraded encrypted storage with AI superpowers.
        </div>
      </footer>
    </div>
  );
};

export default Index;