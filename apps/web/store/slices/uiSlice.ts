
import { createSlice, PayloadAction, createSelector } from '@reduxjs/toolkit';
import { Message, type MadeBy } from '../../types';
import type { RootState } from '../store';

interface UIState {
  chat: {
    messages: Message[];
    input: string;
    isThinking: boolean; 
    activeContextId: string | null; // ID of the theory currently being discussed
  };
  activeFileId: string | null; // Globally tracks the currently "open" investigation
  isSearchOpen: boolean;
  updateModal: {
    isOpen: boolean;
    lastSeenVersion: string;
  };
}

const initialState: UIState = {
  chat: {
    messages: [],
    input: '',
    isThinking: false,
    activeContextId: null,
  },
  activeFileId: null,
  isSearchOpen: false,
  updateModal: {
    isOpen: false,
    lastSeenVersion: '0.0.0',
  },
};

export const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    // --- Global Search ---
    setSearchOpen: (state, action: PayloadAction<boolean>) => {
      state.isSearchOpen = action.payload;
    },

    // --- Active File Tracking (Workflow Continuity) ---
    setActiveFile: (state, action: PayloadAction<string | null>) => {
        state.activeFileId = action.payload;
    },

    // --- Chat Logic ---
    setChatMessages: (state, action: PayloadAction<Message[]>) => {
      state.chat.messages = action.payload;
    },
    addChatMessage: (state, action: PayloadAction<Message>) => {
      state.chat.messages.push(action.payload);
    },
    updateLastChatMessage: (state, action: PayloadAction<string>) => {
      const lastMsg = state.chat.messages[state.chat.messages.length - 1];
      if (lastMsg) {
        lastMsg.text = action.payload;
      }
    },
    /** Known before the first word arrives, so the reply never carries the wrong name. */
    setReplyOrigin: (state, action: PayloadAction<Message['origin']>) => {
      const reply = state.chat.messages.at(-1);
      if (reply?.isStreaming) reply.origin = action.payload;
    },
    setReplyMadeBy: (state, action: PayloadAction<MadeBy>) => {
      const reply = state.chat.messages.at(-1);
      if (reply?.isStreaming) reply.madeBy = action.payload;
    },
    finalizeLastChatMessage: (state, action: PayloadAction<{ text: string, verdict: Message['verdict'], origin?: Message['origin'] }>) => {
       const lastMsg = state.chat.messages[state.chat.messages.length - 1];
       if (lastMsg) {
         lastMsg.text = action.payload.text;
         lastMsg.verdict = action.payload.verdict;
         if (action.payload.origin) lastMsg.origin = action.payload.origin;
         lastMsg.isStreaming = false;
         if (!lastMsg.timestamp) lastMsg.timestamp = Date.now();
       }
    },
    cancelStreamingReply: (state, action: PayloadAction<string>) => {
      const reply = state.chat.messages.at(-1);
      if (reply?.isStreaming) {
        reply.text = action.payload;
        reply.origin = 'system';
        reply.isStreaming = false;
        reply.timestamp ??= Date.now();
      }
      state.chat.isThinking = false;
    },
    setChatInput: (state, action: PayloadAction<string>) => {
      state.chat.input = action.payload;
    },
    /** Leaves a draft alone that was changed after it was sent. */
    clearSentDraft: (state, action: PayloadAction<string>) => {
      if (state.chat.input === action.payload) state.chat.input = '';
    },
    setChatThinking: (state, action: PayloadAction<boolean>) => {
      state.chat.isThinking = action.payload;
    },
    // Enhanced: Inject Context
    injectChatContext: (state, action: PayloadAction<{ contextId: string; initialMessage?: string }>) => {
        // Critical: If context changes, we MUST wipe the previous conversation to prevent context bleeding
        if (state.chat.activeContextId !== action.payload.contextId) {
            state.chat.messages = [];
        }
        
        state.chat.activeContextId = action.payload.contextId;
        if (action.payload.initialMessage) {
            state.chat.input = action.payload.initialMessage;
        }
    },
    clearChat: (state) => {
      state.chat.messages = [];
      state.chat.input = '';
      state.chat.isThinking = false;
      state.chat.activeContextId = null;
    },

    // --- System Repair ---
    // Resets transient states (like loading spinners) that might get stuck in Redux Persist
    resetTransientState: (state) => {
      state.chat.isThinking = false;
      state.isSearchOpen = false;
      
      // Clean up any streaming flags in messages
      state.chat.messages.forEach(msg => {
        if (msg.isStreaming) msg.isStreaming = false;
      });
    },
    // --- Update Modal Management ---
    showUpdateModal: (state) => {
      state.updateModal.isOpen = true;
    },
    
    hideUpdateModal: (state) => {
      state.updateModal.isOpen = false;
    },

    dismissUpdateModal: (state, action: PayloadAction<string>) => {
      state.updateModal.isOpen = false;
      state.updateModal.lastSeenVersion = action.payload;
    },  },
});

// --- Optimized Selectors ---

const selectUI = (state: RootState) => state.ui;

export const selectChatState = createSelector(
  [selectUI],
  (ui) => ui.chat
);

export const selectActiveFile = (state: RootState) => state.ui.activeFileId;

export const { 
  setSearchOpen, setActiveFile,
  setChatMessages, addChatMessage, updateLastChatMessage, setReplyOrigin, setReplyMadeBy, finalizeLastChatMessage, cancelStreamingReply,
  setChatInput, clearSentDraft, setChatThinking, clearChat, injectChatContext,
  resetTransientState,
  showUpdateModal, hideUpdateModal, dismissUpdateModal
} = uiSlice.actions;

export default uiSlice.reducer;
