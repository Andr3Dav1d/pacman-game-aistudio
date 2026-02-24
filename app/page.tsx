import PacmanGame from '@/components/Game/PacmanGame';

export default function Home() {
  return (
    <main className="min-h-screen bg-[#050505] selection:bg-yellow-500 selection:text-black">
      {/* Hero Section */}
      <div className="relative overflow-hidden pt-16 pb-8 px-4">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full max-w-4xl bg-blue-600/10 blur-[120px] rounded-full"></div>
        
        <div className="relative max-w-7xl mx-auto text-center">
          <h1 className="text-6xl md:text-8xl font-black tracking-tighter italic text-white mb-4 uppercase">
            Retro <span className="text-yellow-400">Pac</span>-Man
          </h1>
          <p className="text-gray-400 max-w-xl mx-auto text-sm md:text-base font-medium tracking-tight">
            A modern full-stack tribute to the 1980s arcade classic. 
            Built with Next.js, SQLite, and pure nostalgia.
          </p>
        </div>
      </div>

      {/* Game Component */}
      <PacmanGame />

      {/* Instructions Section */}
      <section className="max-w-4xl mx-auto py-16 px-4">
        <div className="grid md:grid-cols-3 gap-8">
          <div className="p-6 bg-white/5 border border-white/10 rounded-2xl">
            <h3 className="text-yellow-400 font-bold mb-2 uppercase tracking-tighter">The Mission</h3>
            <p className="text-xs text-gray-400 leading-relaxed">
              Navigate Pac-Man through the maze and eat all the dots to advance. Avoid the ghosts at all costs!
            </p>
          </div>
          <div className="p-6 bg-white/5 border border-white/10 rounded-2xl">
            <h3 className="text-blue-400 font-bold mb-2 uppercase tracking-tighter">Power Pellets</h3>
            <p className="text-xs text-gray-400 leading-relaxed">
              Eat the large flashing pellets to turn the ghosts blue. While they are scared, you can eat them for bonus points!
            </p>
          </div>
          <div className="p-6 bg-white/5 border border-white/10 rounded-2xl">
            <h3 className="text-purple-400 font-bold mb-2 uppercase tracking-tighter">High Scores</h3>
            <p className="text-xs text-gray-400 leading-relaxed">
              Your scores are saved in our real-time database. Compete with others to reach the top of the Hall of Fame!
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 px-4 border-t border-white/5">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex flex-col gap-1">
            <span className="text-xs font-bold text-white tracking-widest uppercase">Arcade Engine v1.0</span>
            <span className="text-[10px] text-gray-500">© 2026 Retro Gaming Studio. All rights reserved.</span>
          </div>
          
          <div className="flex gap-8">
            <div className="flex flex-col gap-1">
              <span className="text-[10px] text-gray-500 uppercase">Backend</span>
              <span className="text-xs font-bold text-blue-400">Next.js API</span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-[10px] text-gray-500 uppercase">Database</span>
              <span className="text-xs font-bold text-emerald-400">SQLite 3</span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-[10px] text-gray-500 uppercase">Logic</span>
              <span className="text-xs font-bold text-purple-400">Custom Engine</span>
            </div>
          </div>
        </div>
      </footer>
    </main>
  );
}
