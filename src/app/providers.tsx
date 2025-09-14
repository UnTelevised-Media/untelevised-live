"use client";

import { ReactNode } from "react";
import { ThemeProvider } from "next-themes";
import { StreamProvider } from "@/stores/stream-store";
import { ChatProvider } from "@/stores/chat-store";
import { UserProvider } from "@/stores/user-store";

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
      <UserProvider>
        <StreamProvider>
          <ChatProvider>{children}</ChatProvider>
        </StreamProvider>
      </UserProvider>
    </ThemeProvider>
  );
};

export default Providers;
