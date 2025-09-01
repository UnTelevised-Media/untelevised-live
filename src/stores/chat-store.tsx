"use client";

import {
  createContext,
  useContext,
  useReducer,
  ReactNode,
  useCallback,
  useMemo,
} from "react";
import { ChatMessage, User } from "@/types";

interface ChatState {
  messages: ChatMessage[];
  users: Map<string, User>;
  isConnected: boolean;
  isLoading: boolean;
  error: string | null;
  roomId: string | null;
  unreadCount: number;
}

type ChatAction =
  | { type: "ADD_MESSAGE"; payload: ChatMessage }
  | { type: "ADD_MESSAGES"; payload: ChatMessage[] }
  | { type: "REMOVE_MESSAGE"; payload: string }
  | { type: "CLEAR_MESSAGES" }
  | { type: "ADD_USER"; payload: User }
  | { type: "REMOVE_USER"; payload: string }
  | { type: "UPDATE_USER"; payload: { id: string; updates: Partial<User> } }
  | { type: "SET_CONNECTED"; payload: boolean }
  | { type: "SET_LOADING"; payload: boolean }
  | { type: "SET_ERROR"; payload: string | null }
  | { type: "SET_ROOM_ID"; payload: string | null }
  | { type: "SET_UNREAD_COUNT"; payload: number }
  | { type: "INCREMENT_UNREAD" }
  | { type: "RESET_UNREAD" };

const initialState: ChatState = {
  messages: [],
  users: new Map(),
  isConnected: false,
  isLoading: false,
  error: null,
  roomId: null,
  unreadCount: 0,
};

function chatReducer(state: ChatState, action: ChatAction): ChatState {
  switch (action.type) {
    case "ADD_MESSAGE":
      return {
        ...state,
        messages: [...state.messages, action.payload].slice(-1000), // Keep last 1000 messages
        unreadCount: state.unreadCount + 1,
      };

    case "ADD_MESSAGES":
      return {
        ...state,
        messages: [...state.messages, ...action.payload].slice(-1000),
      };

    case "REMOVE_MESSAGE":
      return {
        ...state,
        messages: state.messages.filter((msg) => msg.id !== action.payload),
      };

    case "CLEAR_MESSAGES":
      return {
        ...state,
        messages: [],
        unreadCount: 0,
      };

    case "ADD_USER":
      return {
        ...state,
        users: new Map(state.users).set(action.payload.id, action.payload),
      };

    case "REMOVE_USER":
      const newUsers = new Map(state.users);
      newUsers.delete(action.payload);
      return {
        ...state,
        users: newUsers,
      };

    case "UPDATE_USER":
      const existingUser = state.users.get(action.payload.id);
      if (!existingUser) return state;

      const updatedUser = { ...existingUser, ...action.payload.updates };
      return {
        ...state,
        users: new Map(state.users).set(action.payload.id, updatedUser),
      };

    case "SET_CONNECTED":
      return {
        ...state,
        isConnected: action.payload,
        error: action.payload ? null : state.error,
      };

    case "SET_LOADING":
      return {
        ...state,
        isLoading: action.payload,
      };

    case "SET_ERROR":
      return {
        ...state,
        error: action.payload,
        isLoading: false,
        isConnected: false,
      };

    case "SET_ROOM_ID":
      return {
        ...state,
        roomId: action.payload,
      };

    case "SET_UNREAD_COUNT":
      return {
        ...state,
        unreadCount: action.payload,
      };

    case "INCREMENT_UNREAD":
      return {
        ...state,
        unreadCount: state.unreadCount + 1,
      };

    case "RESET_UNREAD":
      return {
        ...state,
        unreadCount: 0,
      };

    default:
      return state;
  }
}

interface ChatContextType {
  state: ChatState;
  addMessage: (message: ChatMessage) => void;
  addMessages: (messages: ChatMessage[]) => void;
  removeMessage: (messageId: string) => void;
  clearMessages: () => void;
  addUser: (user: User) => void;
  removeUser: (userId: string) => void;
  updateUser: (userId: string, updates: Partial<User>) => void;
  setConnected: (connected: boolean) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setRoomId: (roomId: string | null) => void;
  resetUnreadCount: () => void;
  getUser: (userId: string) => User | undefined;
  getAllUsers: () => User[];
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

export function ChatProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(chatReducer, initialState);

  const addMessage = useCallback((message: ChatMessage) => {
    dispatch({ type: "ADD_MESSAGE", payload: message });
  }, []);

  const addMessages = useCallback((messages: ChatMessage[]) => {
    dispatch({ type: "ADD_MESSAGES", payload: messages });
  }, []);

  const removeMessage = useCallback((messageId: string) => {
    dispatch({ type: "REMOVE_MESSAGE", payload: messageId });
  }, []);

  const clearMessages = useCallback(() => {
    dispatch({ type: "CLEAR_MESSAGES" });
  }, []);

  const addUser = useCallback((user: User) => {
    dispatch({ type: "ADD_USER", payload: user });
  }, []);

  const removeUser = useCallback((userId: string) => {
    dispatch({ type: "REMOVE_USER", payload: userId });
  }, []);

  const updateUser = useCallback((userId: string, updates: Partial<User>) => {
    dispatch({ type: "UPDATE_USER", payload: { id: userId, updates } });
  }, []);

  const setConnected = useCallback((connected: boolean) => {
    dispatch({ type: "SET_CONNECTED", payload: connected });
  }, []);

  const setLoading = useCallback((loading: boolean) => {
    dispatch({ type: "SET_LOADING", payload: loading });
  }, []);

  const setError = useCallback((error: string | null) => {
    dispatch({ type: "SET_ERROR", payload: error });
  }, []);

  const setRoomId = useCallback((roomId: string | null) => {
    dispatch({ type: "SET_ROOM_ID", payload: roomId });
  }, []);

  const resetUnreadCount = useCallback(() => {
    dispatch({ type: "RESET_UNREAD" });
  }, []);

  const getUser = useCallback(
    (userId: string) => {
      return state.users.get(userId);
    },
    [state.users]
  );

  const getAllUsers = useCallback(() => {
    return Array.from(state.users.values());
  }, [state.users]);

  const value: ChatContextType = useMemo(
    () => ({
      state,
      addMessage,
      addMessages,
      removeMessage,
      clearMessages,
      addUser,
      removeUser,
      updateUser,
      setConnected,
      setLoading,
      setError,
      setRoomId,
      resetUnreadCount,
      getUser,
      getAllUsers,
    }),
    [
      state,
      addMessage,
      addMessages,
      removeMessage,
      clearMessages,
      addUser,
      removeUser,
      updateUser,
      setConnected,
      setLoading,
      setError,
      setRoomId,
      resetUnreadCount,
      getUser,
      getAllUsers,
    ]
  );

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}

export function useChat() {
  const context = useContext(ChatContext);
  if (context === undefined) {
    throw new Error("useChat must be used within a ChatProvider");
  }
  return context;
}
