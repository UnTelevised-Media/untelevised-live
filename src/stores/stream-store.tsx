'use client'

import { createContext, useContext, useReducer, ReactNode } from 'react'
import { Stream, StreamQuality } from '@/types'

interface StreamState {
  streams: Map<string, Stream>
  activeStreamId: string | null
  isLoading: boolean
  error: string | null
  qualities: Map<string, StreamQuality[]>
  currentQualities: Map<string, StreamQuality>
}

type StreamAction =
  | { type: 'ADD_STREAM'; payload: Stream }
  | { type: 'REMOVE_STREAM'; payload: string }
  | { type: 'UPDATE_STREAM'; payload: { id: string; updates: Partial<Stream> } }
  | { type: 'SET_ACTIVE_STREAM'; payload: string | null }
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_ERROR'; payload: string | null }
  | { type: 'SET_QUALITIES'; payload: { streamId: string; qualities: StreamQuality[] } }
  | { type: 'SET_CURRENT_QUALITY'; payload: { streamId: string; quality: StreamQuality } }
  | { type: 'CLEAR_STREAMS' }

const initialState: StreamState = {
  streams: new Map(),
  activeStreamId: null,
  isLoading: false,
  error: null,
  qualities: new Map(),
  currentQualities: new Map(),
}

function streamReducer(state: StreamState, action: StreamAction): StreamState {
  switch (action.type) {
    case 'ADD_STREAM':
      return {
        ...state,
        streams: new Map(state.streams).set(action.payload.id, action.payload),
        error: null,
      }

    case 'REMOVE_STREAM':
      const newStreams = new Map(state.streams)
      newStreams.delete(action.payload)
      const newQualities = new Map(state.qualities)
      newQualities.delete(action.payload)
      const newCurrentQualities = new Map(state.currentQualities)
      newCurrentQualities.delete(action.payload)
      
      return {
        ...state,
        streams: newStreams,
        qualities: newQualities,
        currentQualities: newCurrentQualities,
        activeStreamId: state.activeStreamId === action.payload ? null : state.activeStreamId,
      }

    case 'UPDATE_STREAM':
      const existingStream = state.streams.get(action.payload.id)
      if (!existingStream) {return state}
      
      const updatedStream = { ...existingStream, ...action.payload.updates }
      return {
        ...state,
        streams: new Map(state.streams).set(action.payload.id, updatedStream),
      }

    case 'SET_ACTIVE_STREAM':
      return {
        ...state,
        activeStreamId: action.payload,
      }

    case 'SET_LOADING':
      return {
        ...state,
        isLoading: action.payload,
      }

    case 'SET_ERROR':
      return {
        ...state,
        error: action.payload,
        isLoading: false,
      }

    case 'SET_QUALITIES':
      return {
        ...state,
        qualities: new Map(state.qualities).set(action.payload.streamId, action.payload.qualities),
      }

    case 'SET_CURRENT_QUALITY':
      return {
        ...state,
        currentQualities: new Map(state.currentQualities).set(action.payload.streamId, action.payload.quality),
      }

    case 'CLEAR_STREAMS':
      return initialState

    default:
      return state
  }
}

interface StreamContextType {
  state: StreamState
  addStream: (stream: Stream) => void
  removeStream: (streamId: string) => void
  updateStream: (streamId: string, updates: Partial<Stream>) => void
  setActiveStream: (streamId: string | null) => void
  setLoading: (loading: boolean) => void
  setError: (error: string | null) => void
  setQualities: (streamId: string, qualities: StreamQuality[]) => void
  setCurrentQuality: (streamId: string, quality: StreamQuality) => void
  clearStreams: () => void
  getStream: (streamId: string) => Stream | undefined
  getAllStreams: () => Stream[]
  getActiveStream: () => Stream | undefined
}

const StreamContext = createContext<StreamContextType | undefined>(undefined)

export const StreamProvider = ({ children }: { children: ReactNode }) => {
  const [state, dispatch] = useReducer(streamReducer, initialState)

  const addStream = (stream: Stream) => {
    dispatch({ type: 'ADD_STREAM', payload: stream })
  }

  const removeStream = (streamId: string) => {
    dispatch({ type: 'REMOVE_STREAM', payload: streamId })
  }

  const updateStream = (streamId: string, updates: Partial<Stream>) => {
    dispatch({ type: 'UPDATE_STREAM', payload: { id: streamId, updates } })
  }

  const setActiveStream = (streamId: string | null) => {
    dispatch({ type: 'SET_ACTIVE_STREAM', payload: streamId })
  }

  const setLoading = (loading: boolean) => {
    dispatch({ type: 'SET_LOADING', payload: loading })
  }

  const setError = (error: string | null) => {
    dispatch({ type: 'SET_ERROR', payload: error })
  }

  const setQualities = (streamId: string, qualities: StreamQuality[]) => {
    dispatch({ type: 'SET_QUALITIES', payload: { streamId, qualities } })
  }

  const setCurrentQuality = (streamId: string, quality: StreamQuality) => {
    dispatch({ type: 'SET_CURRENT_QUALITY', payload: { streamId, quality } })
  }

  const clearStreams = () => {
    dispatch({ type: 'CLEAR_STREAMS' })
  }

  const getStream = (streamId: string) => {
    return state.streams.get(streamId)
  }

  const getAllStreams = () => {
    return Array.from(state.streams.values())
  }

  const getActiveStream = () => {
    return state.activeStreamId ? state.streams.get(state.activeStreamId) : undefined
  }

  const value: StreamContextType = {
    state,
    addStream,
    removeStream,
    updateStream,
    setActiveStream,
    setLoading,
    setError,
    setQualities,
    setCurrentQuality,
    clearStreams,
    getStream,
    getAllStreams,
    getActiveStream,
  }

  return (
    <StreamContext.Provider value={value}>
      {children}
    </StreamContext.Provider>
  )
}

export function useStream() {
  const context = useContext(StreamContext)
  if (context === undefined) {
    throw new Error('useStream must be used within a StreamProvider')
  }
  return context
}
