import ChatPanel from "@/components/chat/ChatPanel";
import { OfflineFallback } from "@/components/video/OfflineFallback";
import ClientOnly from "@/components/ClientOnly";
import HomePageClient from "@/components/HomePageClient";

const HomePage = () => {
  return (
    <ClientOnly
      fallback={
        <div className="min-h-screen bg-black text-white">
          <div className="container mx-auto px-4 py-8">
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 h-[calc(100vh-8rem)]">
              {/* Main video area */}
              <div className="lg:col-span-3">
                <OfflineFallback
                  className="w-full h-full"
                  showControls={true}
                  autoplay={true}
                  muted={true}
                />
              </div>

              {/* Chat panel */}
              <div className="lg:col-span-1">
                <ChatPanel />
              </div>
            </div>
          </div>
        </div>
      }
    >
      <HomePageClient />
    </ClientOnly>
  );
};

export default HomePage;
