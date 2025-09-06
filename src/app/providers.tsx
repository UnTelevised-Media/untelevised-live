"use client";

import { ReactNode } from "react";
import { ThemeProvider } from "next-themes";
import { StreamProvider } from "@/stores/stream-store";
import { ChatProvider } from "@/stores/chat-store";
import { SimpleAuthProvider } from "@/components/auth/SimpleAuthProvider";

interface ProvidersProps {
  children: ReactNode;
}

const Providers = ({ children }: ProvidersProps) => {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="dark"
      enableSystem={false}
      disableTransitionOnChange
    >
      <SimpleAuthProvider>
        <StreamProvider>
          <ChatProvider>{children}</ChatProvider>
        </StreamProvider>
      </SimpleAuthProvider>
    </ThemeProvider>
  );
};

export default Providers;
