
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { StudyMode, AmbianceType } from './types';
import { AMBIANCE_OPTIONS } from './constants';
import PomodoroTimer from './components/PomodoroTimer';
import AmbianceControls from './components/AmbianceControls';
import { supabase } from './services/supabaseClient';
import type { RealtimeChannel } from '@supabase/supabase-js';

const EXPLORE_COURSES = ['CSEC 201', 'NSSA 245', 'MATH 221'];

const App: React.FC = () => {
  const [mode, setMode] = useState<StudyMode>(StudyMode.IDLE);
  const [ambiance, setAmbiance] = useState<AmbianceType>(AmbianceType.COZY_ROOM);
  const [isFriendsModalOpen, setIsFriendsModalOpen] = useState(false);
  const [friendsFlow, setFriendsFlow] = useState<'join' | 'create' | null>(null);
  const [friendsJoinCode, setFriendsJoinCode] = useState('');
  const [friendsRoomCode, setFriendsRoomCode] = useState('');
  const [isExploreModalOpen, setIsExploreModalOpen] = useState(false);
  const [exploreFlow, setExploreFlow] = useState<'browse' | 'create' | null>(null);
  const [exploreCourse, setExploreCourse] = useState('');
  const [exploreRoomName, setExploreRoomName] = useState('');
  const [exploreRooms, setExploreRooms] = useState<Array<{
    id: string;
    course_code: string;
    room_name: string;
    creator_name: string;
    created_at: string;
    participant_count: number;
  }>>([]);
  const [exploreSelectedCourse, setExploreSelectedCourse] = useState('');
  const [exploreSelectedRoomId, setExploreSelectedRoomId] = useState('');
  const [exploreBusy, setExploreBusy] = useState(false);
  const [exploreError, setExploreError] = useState('');
  const [activeRoomCode, setActiveRoomCode] = useState('');
  const [activeRoomType, setActiveRoomType] = useState<StudyMode.FRIENDS | StudyMode.EXPLORE | null>(null);
  const [activeExploreRoomName, setActiveExploreRoomName] = useState('');
  const [activeExploreCourse, setActiveExploreCourse] = useState('');
  const [activeExploreCreator, setActiveExploreCreator] = useState('');
  const [isRoomBusy, setIsRoomBusy] = useState(false);
  const [roomError, setRoomError] = useState('');
  const [participants, setParticipants] = useState<Array<{ id: string; name: string }>>([]);
  const [selfId] = useState(() => `user_${Math.random().toString(36).slice(2, 10)}`);
  const [defaultName] = useState(() => `Scholar ${Math.floor(100 + Math.random() * 900)}`);
  const [selfName, setSelfName] = useState('');
  const [chatMessages, setChatMessages] = useState<Array<{ id: string; name: string; text: string; timestamp: number; isSelf?: boolean; status?: 'pending' | 'sent' | 'failed'; tempId?: string }>>([]);
  const [chatInput, setChatInput] = useState('');
  const [chatUnreadCount, setChatUnreadCount] = useState(0);
  const [typingUsers, setTypingUsers] = useState<Array<{ id: string; name: string }>>([]);
  const [isChatFocused, setIsChatFocused] = useState(false);
  const [isCodeCopied, setIsCodeCopied] = useState(false);
  const [chatHasMore, setChatHasMore] = useState(true);
  const [chatLoadingMore, setChatLoadingMore] = useState(false);
  const [chatCursor, setChatCursor] = useState<string | null>(null);
  const [chatHistoryError, setChatHistoryError] = useState('');
  const channelRef = useRef<RealtimeChannel | null>(null);
  const messageIdsRef = useRef<Set<string>>(new Set());
  const typingTimeoutRef = useRef<number | null>(null);
  const typingUsersRef = useRef<Map<string, { name: string; timeoutId: number }>>(new Map());
  const chatListRef = useRef<HTMLDivElement | null>(null);
  const [isChatAtBottom, setIsChatAtBottom] = useState(true);

  const generateRoomCode = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 6; i += 1) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    return code;
  };

  const openFriendsModal = () => {
    setIsFriendsModalOpen(true);
    setFriendsFlow(null);
    setFriendsJoinCode('');
    setFriendsRoomCode('');
    setIsRoomBusy(false);
    setRoomError('');
  };

  const openExploreModal = () => {
    setIsExploreModalOpen(true);
    setExploreFlow(null);
    setExploreCourse(EXPLORE_COURSES[0]);
    setExploreRoomName('');
    setExploreSelectedCourse('');
    setExploreSelectedRoomId('');
    setExploreError('');
  };

  const fetchExploreRooms = async () => {
    const { data, error } = await supabase
      .from('study_rooms')
      .select('id, course_code, room_name, creator_name, created_at, participant_count')
      .eq('is_active', true)
      .order('created_at', { ascending: false });

    if (error || !data) {
      setExploreError('Could not load study rooms.');
      return;
    }

    setExploreRooms(data as typeof exploreRooms);
  };

  const effectiveName = selfName.trim() || defaultName;

  const enterFriendsRoom = () => {
    setMode(StudyMode.FRIENDS);
    setActiveRoomType(StudyMode.FRIENDS);
    setIsFriendsModalOpen(false);
  };

  const exitSession = async () => {
    if (channelRef.current) {
      await channelRef.current.unsubscribe();
      channelRef.current = null;
    }
    if (activeRoomType === StudyMode.EXPLORE && activeRoomCode) {
      const { data } = await supabase
        .from('study_rooms')
        .select('participant_count')
        .eq('id', activeRoomCode)
        .single();
      const currentCount = data?.participant_count ?? 0;
      const nextCount = Math.max(0, currentCount - 1);
      await supabase
        .from('study_rooms')
        .update({
          participant_count: nextCount,
          is_active: nextCount > 0
        })
        .eq('id', activeRoomCode);
    }
    setParticipants([]);
    setChatMessages([]);
    setChatInput('');
    setChatUnreadCount(0);
    announceTyping(false);
    if (typingTimeoutRef.current) {
      window.clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }
    setChatHasMore(true);
    setChatLoadingMore(false);
    setChatCursor(null);
    setChatHistoryError('');
    setTypingUsers([]);
    messageIdsRef.current.clear();
    setActiveRoomCode('');
    setActiveRoomType(null);
    setActiveExploreRoomName('');
    setActiveExploreCourse('');
    setActiveExploreCreator('');
    setMode(StudyMode.IDLE);
  };

  const createRoomAndEnter = async () => {
    setIsRoomBusy(true);
    setRoomError('');

    let code = friendsRoomCode || generateRoomCode();
    if (!friendsRoomCode) {
      setFriendsRoomCode(code);
    }
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const { error } = await supabase.from('rooms').insert({ code });

      if (!error) {
        setFriendsRoomCode(code);
    setActiveRoomCode(code);
    enterFriendsRoom();
    setIsRoomBusy(false);
    return;
      }

      const isDuplicate = error.code === '23505' || error.message.toLowerCase().includes('duplicate');
      if (isDuplicate) {
        code = generateRoomCode();
        continue;
      }

      setRoomError('Could not create a room. Please try again.');
      break;
    }

    setIsRoomBusy(false);
  };

  const createExploreRoomAndEnter = async () => {
    if (!exploreRoomName.trim()) {
      setExploreError('Please enter a room name.');
      return;
    }

    const course = exploreCourse || EXPLORE_COURSES[0];
    setExploreBusy(true);
    setExploreError('');

    const { data: existing } = await supabase
      .from('study_rooms')
      .select('id')
      .eq('creator_name', effectiveName)
      .eq('is_active', true);

    if (existing && existing.length > 0) {
      setExploreError('You already have an active room. Close it before creating another.');
      setExploreBusy(false);
      return;
    }

    const { data, error } = await supabase
      .from('study_rooms')
      .insert({
        course_code: course,
        room_name: exploreRoomName.trim(),
        creator_name: effectiveName,
        participant_count: 1,
        is_active: true
      })
      .select('id, course_code, room_name, creator_name')
      .single();

    if (error || !data) {
      setExploreError('Could not create the room. Please try again.');
      setExploreBusy(false);
      return;
    }

    setActiveRoomType(StudyMode.EXPLORE);
    setActiveRoomCode(data.id);
    setActiveExploreRoomName(data.room_name);
    setActiveExploreCourse(data.course_code);
    setActiveExploreCreator(data.creator_name);
    setMode(StudyMode.EXPLORE);
    setIsExploreModalOpen(false);
    setExploreBusy(false);
  };

  const joinExploreRoom = async () => {
    if (!exploreSelectedRoomId) {
      setExploreError('Select a room first.');
      return;
    }
    setExploreBusy(true);
    setExploreError('');

    const { data, error } = await supabase
      .from('study_rooms')
      .select('id, course_code, room_name, creator_name, participant_count')
      .eq('id', exploreSelectedRoomId)
      .single();

    if (error || !data) {
      setExploreError('Could not join the room.');
      setExploreBusy(false);
      return;
    }

    const nextCount = (data.participant_count ?? 0) + 1;
    await supabase
      .from('study_rooms')
      .update({ participant_count: nextCount, is_active: true })
      .eq('id', data.id);

    setActiveRoomType(StudyMode.EXPLORE);
    setActiveRoomCode(data.id);
    setActiveExploreRoomName(data.room_name);
    setActiveExploreCourse(data.course_code);
    setActiveExploreCreator(data.creator_name);
    setMode(StudyMode.EXPLORE);
    setIsExploreModalOpen(false);
    setExploreBusy(false);
  };

  const joinRoomAndEnter = async () => {
    const code = friendsJoinCode.trim().toUpperCase();
    if (!code) return;

    setIsRoomBusy(true);
    setRoomError('');

    const { data, error } = await supabase
      .from('rooms')
      .select('id')
      .eq('code', code)
      .maybeSingle();

    if (error) {
      setRoomError('Could not verify the room code. Please try again.');
      setIsRoomBusy(false);
      return;
    }

    if (!data) {
      setRoomError('Room not found. Double-check the code.');
      setIsRoomBusy(false);
      return;
    }

    setActiveRoomCode(code);
    enterFriendsRoom();
    setIsRoomBusy(false);
  };

  const currentAmbianceConfig = useMemo(() => 
    AMBIANCE_OPTIONS.find(a => a.type === ambiance) || AMBIANCE_OPTIONS[0],
    [ambiance]
  );

  const activeMessagesConfig = useMemo(() => {
    if (!activeRoomType || !activeRoomCode) return null;
    if (activeRoomType === StudyMode.FRIENDS) {
      return {
        table: 'messages',
        column: 'room_code',
        value: activeRoomCode.trim().toUpperCase()
      };
    }
    return {
      table: 'study_messages',
      column: 'room_id',
      value: activeRoomCode
    };
  }, [activeRoomType, activeRoomCode]);

  useEffect(() => {
    if ((mode !== StudyMode.FRIENDS && mode !== StudyMode.EXPLORE) || !activeRoomCode || !activeRoomType) return undefined;

    const channel = supabase.channel(`${activeRoomType.toLowerCase()}:${activeRoomCode}`, {
      config: { presence: { key: selfId } }
    });

    channelRef.current = channel;

    channel.on('presence', { event: 'sync' }, () => {
      const state = channel.presenceState();
      const roomParticipants: Array<{ id: string; name: string }> = [];

      Object.entries(state).forEach(([key, presences]) => {
        (presences as Array<{ name?: string }>).forEach((presence) => {
          roomParticipants.push({
            id: key,
            name: presence.name || 'Guest'
          });
        });
      });

      setParticipants(roomParticipants);
    });

    channel.on('broadcast', { event: 'message' }, ({ payload }) => {
      if (!payload || typeof payload.text !== 'string') return;
      const messageId = payload.id || `msg_${Math.random().toString(36).slice(2, 10)}`;
      if (messageIdsRef.current.has(messageId)) return;
      messageIdsRef.current.add(messageId);
      const isSelfMessage = payload.userId === selfId;
      setChatMessages((prev) => [
        ...prev,
        {
          id: messageId,
          name: payload.name || 'Guest',
          text: payload.text,
          timestamp: payload.timestamp || Date.now(),
          isSelf: isSelfMessage
        }
      ]);
      if (!isSelfMessage && !isChatFocused) {
        setChatUnreadCount((prev) => prev + 1);
      }
    });

    channel.on('broadcast', { event: 'typing' }, ({ payload }) => {
      if (!payload || !payload.userId || payload.userId === selfId) return;
      const userId = payload.userId as string;
      const name = (payload.name as string) || 'Guest';
      const map = typingUsersRef.current;

      if (payload.isTyping) {
        if (map.has(userId)) {
          window.clearTimeout(map.get(userId)!.timeoutId);
        }
        const timeoutId = window.setTimeout(() => {
          map.delete(userId);
          setTypingUsers(Array.from(map.entries()).map(([id, entry]) => ({ id, name: entry.name })));
        }, 2500);
        map.set(userId, { name, timeoutId });
        setTypingUsers(Array.from(map.entries()).map(([id, entry]) => ({ id, name: entry.name })));
      } else if (map.has(userId)) {
        window.clearTimeout(map.get(userId)!.timeoutId);
        map.delete(userId);
        setTypingUsers(Array.from(map.entries()).map(([id, entry]) => ({ id, name: entry.name })));
      }
    });

    channel.subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        await channel.track({ name: effectiveName, joinedAt: Date.now() });
      }
    });

    return () => {
      channel.unsubscribe();
      channelRef.current = null;
      setParticipants([]);
      setChatMessages([]);
      setTypingUsers([]);
    };
  }, [mode, activeRoomCode, activeRoomType, selfId, effectiveName]);

  useEffect(() => {
    if ((mode !== StudyMode.FRIENDS && mode !== StudyMode.EXPLORE) || !activeMessagesConfig) return;
    const loadMessages = async () => {
      const { data, error } = await supabase
        .from(activeMessagesConfig.table)
        .select('id, user_id, name, text, created_at')
        .eq(activeMessagesConfig.column, activeMessagesConfig.value)
        .order('created_at', { ascending: true })
        .limit(50);

      if (error) {
        setChatHistoryError('Could not load chat history.');
        return;
      }
      if (!data) return;
      messageIdsRef.current.clear();
      setChatHasMore(data.length === 50);
      setChatCursor(data.length > 0 ? (data[0].created_at as string) : null);
      setChatMessages(
        data.map((row) => {
          const messageId = row.id as string;
          messageIdsRef.current.add(messageId);
          return {
            id: messageId,
            name: row.name || 'Guest',
            text: row.text,
            timestamp: new Date(row.created_at as string).getTime(),
            isSelf: row.user_id === selfId,
            status: 'sent'
          };
        })
      );
    };

    loadMessages();
  }, [mode, activeMessagesConfig, selfId]);

  useEffect(() => {
    if ((mode !== StudyMode.FRIENDS && mode !== StudyMode.EXPLORE) || !activeRoomCode) return;
    setChatUnreadCount(0);
    setChatMessages([]);
    messageIdsRef.current.clear();
    setChatHasMore(true);
    setChatCursor(null);
    setChatHistoryError('');
    setIsChatAtBottom(true);
  }, [mode, activeRoomCode]);

  useEffect(() => {
    const container = chatListRef.current;
    if (!container || chatMessages.length === 0) return;
    if (isChatAtBottom) {
      requestAnimationFrame(() => {
        container.scrollTop = container.scrollHeight;
      });
    }
  }, [chatMessages, isChatAtBottom]);

  const sendChatMessage = async () => {
    const message = chatInput.trim();
    if (!message || !channelRef.current) return;
    if (!activeMessagesConfig) return;

    const tempId = `tmp_${Math.random().toString(36).slice(2, 10)}`;
    const payload = {
      id: tempId,
      name: effectiveName,
      text: message,
      timestamp: Date.now(),
      userId: selfId
    };

    setChatInput('');
    setChatUnreadCount(0);

    setChatMessages((prev) => [
      ...prev,
      {
        id: tempId,
        tempId,
        name: effectiveName,
        text: message,
        timestamp: payload.timestamp,
        isSelf: true,
        status: 'pending'
      }
    ]);

    const insertPayload = activeMessagesConfig.table === 'messages'
      ? {
          room_code: activeMessagesConfig.value,
          user_id: selfId,
          name: effectiveName,
          text: message
        }
      : {
          room_id: activeMessagesConfig.value,
          user_id: selfId,
          name: effectiveName,
          text: message
        };

    const { data, error } = await supabase
      .from(activeMessagesConfig.table)
      .insert(insertPayload)
      .select('id')
      .single();

    if (error || !data?.id) {
      setChatMessages((prev) =>
        prev.map((msg) =>
          msg.id === tempId ? { ...msg, status: 'failed' } : msg
        )
      );
      return;
    }

    const messageId = data.id as string;
    messageIdsRef.current.add(messageId);
    setChatMessages((prev) =>
      prev.map((msg) =>
        msg.id === tempId
          ? { ...msg, id: messageId, status: 'sent' }
          : msg
      )
    );

    await channelRef.current.send({
      type: 'broadcast',
      event: 'message',
      payload: {
        ...payload,
        id: messageId
      }
    });
  };

  const announceTyping = (isTyping: boolean) => {
    if (!channelRef.current) return;
    channelRef.current.send({
      type: 'broadcast',
      event: 'typing',
      payload: {
        userId: selfId,
        name: effectiveName,
        isTyping
      }
    });
  };

  const retryMessage = async (tempId: string) => {
    const message = chatMessages.find((msg) => msg.tempId === tempId);
    if (!message || !channelRef.current || !activeMessagesConfig) return;

    setChatMessages((prev) =>
      prev.map((msg) =>
        msg.tempId === tempId ? { ...msg, status: 'pending' } : msg
      )
    );

    const insertPayload = activeMessagesConfig.table === 'messages'
      ? {
          room_code: activeMessagesConfig.value,
          user_id: selfId,
          name: effectiveName,
          text: message.text
        }
      : {
          room_id: activeMessagesConfig.value,
          user_id: selfId,
          name: effectiveName,
          text: message.text
        };

    const { data, error } = await supabase
      .from(activeMessagesConfig.table)
      .insert(insertPayload)
      .select('id')
      .single();

    if (error || !data?.id) {
      setChatMessages((prev) =>
        prev.map((msg) =>
          msg.tempId === tempId ? { ...msg, status: 'failed' } : msg
        )
      );
      return;
    }

    const messageId = data.id as string;
    messageIdsRef.current.add(messageId);
    setChatMessages((prev) =>
      prev.map((msg) =>
        msg.tempId === tempId
          ? { ...msg, id: messageId, status: 'sent' }
          : msg
      )
    );

    await channelRef.current.send({
      type: 'broadcast',
      event: 'message',
      payload: {
        id: messageId,
        name: effectiveName,
        text: message.text,
        timestamp: Date.now(),
        userId: selfId
      }
    });
  };

  const handleTypingActivity = () => {
    announceTyping(true);
    if (typingTimeoutRef.current) {
      window.clearTimeout(typingTimeoutRef.current);
    }
    typingTimeoutRef.current = window.setTimeout(() => {
      announceTyping(false);
    }, 1500);
  };

  const handleChatScroll = () => {
    const container = chatListRef.current;
    if (!container) return;
    const nearBottom = container.scrollTop + container.clientHeight >= container.scrollHeight - 20;
    setIsChatAtBottom(nearBottom);
  };

  const loadMoreMessages = async () => {
    if (!activeMessagesConfig || !chatHasMore || chatLoadingMore || !chatCursor) return;
    setChatLoadingMore(true);

    const container = chatListRef.current;
    const prevScrollHeight = container?.scrollHeight ?? 0;
    const prevScrollTop = container?.scrollTop ?? 0;

    const { data, error } = await supabase
      .from(activeMessagesConfig.table)
      .select('id, user_id, name, text, created_at')
      .eq(activeMessagesConfig.column, activeMessagesConfig.value)
      .lt('created_at', chatCursor)
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) {
      setChatHistoryError('Could not load more messages.');
      setChatLoadingMore(false);
      return;
    }
    if (!data || data.length === 0) {
      setChatHasMore(false);
      setChatLoadingMore(false);
      return;
    }

    const reversed = [...data].reverse();
    setChatCursor(reversed[0].created_at as string);
    setChatHasMore(data.length === 50);
    setChatMessages((prev) => {
      const next: typeof prev = [];
      reversed.forEach((row) => {
        const messageId = row.id as string;
        if (messageIdsRef.current.has(messageId)) return;
        messageIdsRef.current.add(messageId);
        next.push({
          id: messageId,
          name: row.name || 'Guest',
          text: row.text,
          timestamp: new Date(row.created_at as string).getTime(),
          isSelf: row.user_id === selfId,
          status: 'sent'
        });
      });
      return [...next, ...prev];
    });

    setChatLoadingMore(false);

    if (container) {
      requestAnimationFrame(() => {
        const newScrollHeight = container.scrollHeight;
        container.scrollTop = prevScrollTop + (newScrollHeight - prevScrollHeight);
      });
    }
  };

  const copyRoomCode = async () => {
    if (!activeRoomCode) return;
    try {
      await navigator.clipboard.writeText(activeRoomCode);
      setIsCodeCopied(true);
      window.setTimeout(() => setIsCodeCopied(false), 1500);
    } catch {
      setIsCodeCopied(false);
    }
  };

  const renderLobby = () => (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col items-center justify-center p-6 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-indigo-50 via-white to-slate-50">
      <div className="max-w-4xl w-full flex flex-col items-center">
        <header className="text-center mb-16 animate-[fadeIn_0.8s_ease-out]">
          <div className="inline-block p-4 rounded-3xl bg-indigo-600 text-white mb-6 shadow-2xl shadow-indigo-200">
            <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
            </svg>
          </div>
          <h1 className="text-7xl font-bold tracking-tighter mb-4 text-slate-900">
            FocusVerse
          </h1>
          <p className="text-slate-400 text-xl font-light">Your sanctuary for deep, distraction-free work.</p>
        </header>

        <div className="w-full grid grid-cols-1 md:grid-cols-3 gap-10 place-items-center">
          <button 
            onClick={() => setMode(StudyMode.ALONE)}
            className="group relative w-full max-w-xl h-80 rounded-[2.5rem] overflow-hidden bg-white border border-slate-100 shadow-2xl hover:shadow-indigo-100 hover:border-indigo-200 transition-all duration-500"
          >
            <div className="absolute inset-0 bg-gradient-to-t from-white/95 via-white/40 to-transparent z-10" />
            <img 
              src="https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&q=80&w=1200" 
              className="w-full h-full object-cover grayscale-[20%] group-hover:grayscale-0 group-hover:scale-105 transition-all duration-1000" 
              alt="Enter Sanctuary" 
            />
            <div className="absolute bottom-0 p-8 z-20 w-full text-center">
              <h3 className="text-2xl font-bold text-slate-900 mb-2">Enter Your Sanctuary</h3>
              <p className="text-sm text-slate-500 mb-0 leading-relaxed">Settle into a calm space built for deep, solo flow.</p>
            </div>
          </button>

          <button 
            onClick={openFriendsModal}
            className="group relative w-full max-w-xl h-80 rounded-[2.5rem] overflow-hidden bg-white border border-slate-100 shadow-2xl hover:shadow-indigo-100 hover:border-indigo-200 transition-all duration-500"
          >
            <div className="absolute inset-0 bg-gradient-to-t from-white/95 via-white/40 to-transparent z-10" />
            <img 
              src="https://images.unsplash.com/photo-1521737604893-d14cc237f11d?auto=format&fit=crop&q=80&w=1200" 
              className="w-full h-full object-cover grayscale-[20%] group-hover:grayscale-0 group-hover:scale-105 transition-all duration-1000" 
              alt="Study With Friends" 
            />
            <div className="absolute bottom-0 p-8 z-20 w-full text-center">
              <h3 className="text-2xl font-bold text-slate-900 mb-2">Study With Friends</h3>
              <p className="text-sm text-slate-500 mb-0 leading-relaxed">Lock in together with a shared room and live chat.</p>
            </div>
          </button>

          <button 
            onClick={() => {
              openExploreModal();
              fetchExploreRooms();
            }}
            className="group relative w-full max-w-xl h-80 rounded-[2.5rem] overflow-hidden bg-white border border-slate-100 shadow-2xl hover:shadow-indigo-100 hover:border-indigo-200 transition-all duration-500"
          >
            <div className="absolute inset-0 bg-gradient-to-t from-white/95 via-white/40 to-transparent z-10" />
            <img 
              src="https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&q=80&w=1200" 
              className="w-full h-full object-cover grayscale-[20%] group-hover:grayscale-0 group-hover:scale-105 transition-all duration-1000" 
              alt="Explore Study Spaces" 
            />
            <div className="absolute bottom-0 p-8 z-20 w-full text-center">
              <h3 className="text-2xl font-bold text-slate-900 mb-2">Explore Study Spaces</h3>
              <p className="text-sm text-slate-500 mb-0 leading-relaxed">Discover course‑based rooms and jump into the vibe.</p>
            </div>
          </button>
        </div>
      </div>
    </div>
  );

  const renderStudySpace = () => (
    <div 
      className="h-screen w-full relative flex overflow-hidden transition-all duration-1000"
      style={{
        backgroundImage: `url(${currentAmbianceConfig.imageUrl})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center'
      }}
    >
      {/* Visual Overlay to Soften the Background for Light Mode */}
      <div className="absolute inset-0 bg-white/40 backdrop-blur-[2px]" />

      {/* Modern Dashboard Layout */}
      <div className="relative z-10 flex w-full h-full p-4 lg:p-6 gap-6">
        
        {/* Main Center Area: Timer */}
        <div className="flex-1 flex flex-col relative">
          {/* Top Floating Nav */}
          <div className="flex items-center justify-between p-4 glass-white rounded-3xl border border-white/40 shadow-xl mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-indigo-600 flex items-center justify-center font-bold text-white shadow-lg shadow-indigo-200">
                FV
              </div>
              <div>
                <h2 className="text-slate-800 font-bold text-lg">FocusVerse</h2>
                {activeRoomType === StudyMode.FRIENDS && activeRoomCode && (
                  <div className="flex items-center gap-2 mt-1">
                    <p className="text-slate-400 text-xs font-medium tracking-widest uppercase">
                      Room {activeRoomCode} • {participants.length} in session
                    </p>
                    <button
                      onClick={copyRoomCode}
                      className="px-2 py-1 rounded-xl border border-slate-200 text-[10px] font-semibold uppercase tracking-widest text-slate-500 hover:bg-slate-50 transition"
                    >
                      {isCodeCopied ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                )}
                {activeRoomType === StudyMode.EXPLORE && (
                  <div className="flex items-center gap-2 mt-1">
                    <p className="text-slate-400 text-xs font-medium tracking-widest uppercase">
                      {activeExploreCourse} • {activeExploreRoomName} • {participants.length} in session
                    </p>
                  </div>
                )}
              </div>
            </div>
            
            <button 
              onClick={exitSession}
              className="px-5 py-2 rounded-2xl bg-slate-900 text-white text-xs font-bold uppercase tracking-widest hover:bg-slate-800 transition-all shadow-lg"
            >
              Finish Session
            </button>
          </div>

          <div className="flex-1 flex items-center justify-center">
            <div className="animate-[scaleIn_0.6s_ease-out]">
              <PomodoroTimer />
            </div>
          </div>
        </div>

        {/* Sidebar: Controls */}
        <aside className="w-[380px] h-full flex flex-col gap-6 overflow-y-auto pr-2 pb-2 scroll-smooth animate-[slideLeft_0.5s_ease-out]">
          <AmbianceControls 
            currentAmbiance={ambiance} 
            onAmbianceChange={setAmbiance} 
          />

          {(mode === StudyMode.FRIENDS || mode === StudyMode.EXPLORE) && (
            <div className="glass-white rounded-3xl p-6 border border-white/40 shadow-xl">
              <p className="text-slate-400 text-xs font-medium uppercase tracking-widest mb-4">Room Participants</p>
              <div className="space-y-3">
                {participants.length === 0 && (
                  <p className="text-slate-500 text-sm">Waiting for others to join...</p>
                )}
                {participants.map((participant) => (
                  <div key={participant.id} className="flex items-center justify-between">
                    <span className="text-slate-800 text-sm font-medium">{participant.name}</span>
                    <span className="text-slate-400 text-xs uppercase tracking-widest">Active</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {(mode === StudyMode.FRIENDS || mode === StudyMode.EXPLORE) && (
            <div className="glass-white rounded-3xl p-6 border border-white/40 shadow-xl flex flex-col">
              <div className="flex items-center justify-between mb-4">
                <p className="text-slate-400 text-xs font-medium uppercase tracking-widest">Room Chat</p>
                {chatUnreadCount > 0 && (
                  <span className="min-w-[24px] h-6 px-2 rounded-full bg-indigo-600 text-white text-[10px] font-bold flex items-center justify-center">
                    {chatUnreadCount}
                  </span>
                )}
              </div>
              <div
                ref={chatListRef}
                onScroll={handleChatScroll}
                className="flex-1 space-y-3 overflow-y-auto pr-1 max-h-56"
              >
                {chatHasMore && (
                  <button
                    onClick={loadMoreMessages}
                    disabled={chatLoadingMore}
                    className="w-full rounded-2xl border border-slate-200 bg-white text-slate-500 text-xs font-semibold uppercase tracking-widest py-2 hover:bg-slate-50 transition disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {chatLoadingMore ? 'Loading...' : 'Load earlier messages'}
                  </button>
                )}
                {chatHistoryError && (
                  <div className="rounded-2xl border border-rose-200 bg-rose-50 px-3 py-2 text-rose-700 text-xs">
                    {chatHistoryError}
                  </div>
                )}
                {chatMessages.length === 0 && (
                  <p className="text-slate-500 text-sm">No messages yet. Say hello!</p>
                )}
                {chatMessages.map((message) => (
                  <div key={message.id} className={`rounded-2xl px-4 py-3 ${message.isSelf ? 'bg-indigo-50 border border-indigo-100' : 'bg-white border border-slate-200'}`}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-slate-800 text-xs font-semibold">{message.name}</span>
                      <span className="text-slate-400 text-[10px] uppercase tracking-widest">
                        {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <p className="text-slate-700 text-sm leading-relaxed">{message.text}</p>
                    {message.isSelf && message.status && message.status !== 'sent' && (
                      <div className="mt-2 flex items-center justify-between">
                        <span className={`text-[10px] uppercase tracking-widest ${message.status === 'failed' ? 'text-rose-500' : 'text-slate-400'}`}>
                          {message.status === 'failed' ? 'Failed' : 'Sending...'}
                        </span>
                        {message.status === 'failed' && message.tempId && (
                          <button
                            onClick={() => retryMessage(message.tempId!)}
                            className="text-[10px] uppercase tracking-widest text-slate-600 hover:text-slate-900"
                          >
                            Retry
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
              {typingUsers.length > 0 && (
                <p className="text-slate-400 text-xs mt-3">
                  {typingUsers.map((user) => user.name).join(', ')} typing...
                </p>
              )}
              <div className="mt-4 flex items-center gap-2">
                <input
                  value={chatInput}
                  onChange={(event) => {
                    setChatInput(event.target.value);
                    handleTypingActivity();
                  }}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault();
                      sendChatMessage();
                    }
                  }}
                  onFocus={() => {
                    setIsChatFocused(true);
                    setChatUnreadCount(0);
                  }}
                  onBlur={() => {
                    setIsChatFocused(false);
                    announceTyping(false);
                  }}
                  placeholder="Type a message..."
                  className="flex-1 h-11 px-4 rounded-2xl border border-slate-200 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
                />
                <button
                  onClick={sendChatMessage}
                  disabled={!chatInput.trim()}
                  className="h-11 px-4 rounded-2xl bg-slate-900 text-white text-xs font-bold uppercase tracking-widest hover:bg-slate-800 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Send
                </button>
              </div>
            </div>
          )}
          
          <div className="glass-white rounded-3xl p-6 border border-white/40 shadow-xl text-center">
            <p className="text-slate-400 text-xs font-medium uppercase tracking-widest mb-2">Daily Inspiration</p>
            <p className="text-slate-800 text-sm font-medium leading-relaxed italic">
              "Focus is a matter of deciding what things you're not going to do."
            </p>
          </div>
        </aside>
      </div>

      <style>{`
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes scaleIn { from { opacity: 0; transform: scale(0.95); } to { opacity: 1; transform: scale(1); } }
        @keyframes slideLeft { from { opacity: 0; transform: translateX(30px); } to { opacity: 1; transform: translateX(0); } }
      `}</style>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 font-sans selection:bg-indigo-500/20 selection:text-indigo-900">
      {mode === StudyMode.IDLE ? renderLobby() : renderStudySpace()}

      {isFriendsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
          <div 
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            onClick={() => setIsFriendsModalOpen(false)}
          />
          <div className="relative w-full max-w-2xl glass-white rounded-[2.5rem] p-8 border border-white/60 shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <div>
                <p className="text-slate-400 text-xs font-medium uppercase tracking-widest mb-2">Study With Friends</p>
                <h3 className="text-2xl font-bold text-slate-900">Join a room or create one</h3>
              </div>
              <button 
                onClick={() => setIsFriendsModalOpen(false)}
                className="w-10 h-10 rounded-2xl bg-white text-slate-600 border border-slate-200 hover:bg-slate-50 transition"
                aria-label="Close"
              >
                ✕
              </button>
            </div>

            <div className="mb-6 bg-white rounded-2xl border border-slate-200 p-5">
              <label className="block text-xs font-medium uppercase tracking-widest text-slate-400 mb-2">
                Your name
              </label>
              <input
                value={selfName}
                onChange={(event) => setSelfName(event.target.value)}
                placeholder={defaultName}
                className="w-full h-12 px-4 rounded-2xl border border-slate-200 text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
              <p className="text-slate-400 text-xs mt-2">Leave blank to use “{defaultName}”.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <button 
                onClick={() => setFriendsFlow('join')}
                className={`rounded-2xl p-5 border text-left transition ${friendsFlow === 'join' ? 'border-indigo-200 bg-indigo-50/60' : 'border-slate-200 bg-white'}`}
              >
                <p className="text-slate-500 text-xs uppercase tracking-widest mb-2">Join</p>
                <p className="text-slate-900 font-semibold">Enter a room code</p>
              </button>
              <button 
                onClick={() => {
                  setFriendsFlow('create');
                  setFriendsRoomCode(generateRoomCode());
                  setRoomError('');
                }}
                className={`rounded-2xl p-5 border text-left transition ${friendsFlow === 'create' ? 'border-indigo-200 bg-indigo-50/60' : 'border-slate-200 bg-white'}`}
              >
                <p className="text-slate-500 text-xs uppercase tracking-widest mb-2">Create</p>
                <p className="text-slate-900 font-semibold">Start a new room</p>
              </button>
            </div>

            {roomError && (
              <div className="mb-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-rose-700 text-sm">
                {roomError}
              </div>
            )}

            {friendsFlow === 'join' && (
              <div className="bg-white rounded-2xl border border-slate-200 p-5">
                <label className="block text-xs font-medium uppercase tracking-widest text-slate-400 mb-2">
                  Room code
                </label>
                <input
                  value={friendsJoinCode}
                  onChange={(event) => {
                    const cleaned = event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
                    setFriendsJoinCode(cleaned);
                    setRoomError('');
                  }}
                  placeholder="Enter code, e.g. F7K2QX"
                  className="w-full h-12 px-4 rounded-2xl border border-slate-200 text-slate-800 font-semibold tracking-widest focus:outline-none focus:ring-2 focus:ring-indigo-200"
                />
                <div className="mt-4 flex justify-end">
                  <button
                    onClick={joinRoomAndEnter}
                    disabled={friendsJoinCode.length < 4 || isRoomBusy}
                    className="px-5 py-2 rounded-2xl bg-slate-900 text-white text-xs font-bold uppercase tracking-widest hover:bg-slate-800 transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isRoomBusy ? 'Checking...' : 'Join Room'}
                  </button>
                </div>
              </div>
            )}

            {friendsFlow === 'create' && (
              <div className="bg-white rounded-2xl border border-slate-200 p-5">
                <p className="text-slate-400 text-xs uppercase tracking-widest mb-2">Your room code</p>
                <div className="flex items-center justify-between gap-4">
                  <div className="flex-1 h-12 px-4 rounded-2xl border border-dashed border-indigo-200 bg-indigo-50/40 text-slate-900 font-semibold tracking-[0.35em] flex items-center justify-center">
                    {friendsRoomCode}
                  </div>
                  <button
                    onClick={() => {
                      setFriendsRoomCode(generateRoomCode());
                      setRoomError('');
                    }}
                    className="h-12 px-4 rounded-2xl border border-slate-200 text-slate-600 text-xs font-bold uppercase tracking-widest hover:bg-slate-50 transition-all"
                  >
                    New Code
                  </button>
                </div>
                <div className="mt-4 flex justify-end">
                  <button
                    onClick={createRoomAndEnter}
                    disabled={isRoomBusy}
                    className="px-5 py-2 rounded-2xl bg-slate-900 text-white text-xs font-bold uppercase tracking-widest hover:bg-slate-800 transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isRoomBusy ? 'Creating...' : 'Enter Room'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {isExploreModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
          <div 
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            onClick={() => setIsExploreModalOpen(false)}
          />
          <div className="relative w-full max-w-3xl glass-white rounded-[2.5rem] p-8 border border-white/60 shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <div>
                <p className="text-slate-400 text-xs font-medium uppercase tracking-widest mb-2">Explore Study Spaces</p>
                <h3 className="text-2xl font-bold text-slate-900">Browse or create a course room</h3>
              </div>
              <button 
                onClick={() => setIsExploreModalOpen(false)}
                className="w-10 h-10 rounded-2xl bg-white text-slate-600 border border-slate-200 hover:bg-slate-50 transition"
                aria-label="Close"
              >
                X
              </button>
            </div>

            <div className="mb-6 bg-white rounded-2xl border border-slate-200 p-5">
              <label className="block text-xs font-medium uppercase tracking-widest text-slate-400 mb-2">
                Your name
              </label>
              <input
                value={selfName}
                onChange={(event) => setSelfName(event.target.value)}
                placeholder={defaultName}
                className="w-full h-12 px-4 rounded-2xl border border-slate-200 text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
              <p className="text-slate-400 text-xs mt-2">Leave blank to use “{defaultName}”.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <button 
                onClick={() => {
                  setExploreFlow('browse');
                  setExploreError('');
                  fetchExploreRooms();
                }}
                className={`rounded-2xl p-5 border text-left transition ${exploreFlow === 'browse' ? 'border-indigo-200 bg-indigo-50/60' : 'border-slate-200 bg-white'}`}
              >
                <p className="text-slate-500 text-xs uppercase tracking-widest mb-2">View</p>
                <p className="text-slate-900 font-semibold">Available study rooms</p>
              </button>
              <button 
                onClick={() => {
                  setExploreFlow('create');
                  setExploreError('');
                  setExploreCourse(EXPLORE_COURSES[0]);
                }}
                className={`rounded-2xl p-5 border text-left transition ${exploreFlow === 'create' ? 'border-indigo-200 bg-indigo-50/60' : 'border-slate-200 bg-white'}`}
              >
                <p className="text-slate-500 text-xs uppercase tracking-widest mb-2">Create</p>
                <p className="text-slate-900 font-semibold">Start a new room</p>
              </button>
            </div>

            {exploreError && (
              <div className="mb-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-rose-700 text-sm">
                {exploreError}
              </div>
            )}

            {exploreFlow === 'create' && (
              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
                <div>
                  <label className="block text-xs font-medium uppercase tracking-widest text-slate-400 mb-2">
                    Course code
                  </label>
                  <select
                    value={exploreCourse}
                    onChange={(event) => setExploreCourse(event.target.value)}
                    className="w-full h-12 px-4 rounded-2xl border border-slate-200 text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-200"
                  >
                    {EXPLORE_COURSES.map((course) => (
                      <option key={course} value={course}>{course}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium uppercase tracking-widest text-slate-400 mb-2">
                    Room name
                  </label>
                  <input
                    value={exploreRoomName}
                    onChange={(event) => setExploreRoomName(event.target.value)}
                    placeholder="e.g. Exam prep lounge"
                    className="w-full h-12 px-4 rounded-2xl border border-slate-200 text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-200"
                  />
                </div>
                <div className="flex justify-end">
                  <button
                    onClick={createExploreRoomAndEnter}
                    disabled={exploreBusy}
                    className="px-5 py-2 rounded-2xl bg-slate-900 text-white text-xs font-bold uppercase tracking-widest hover:bg-slate-800 transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {exploreBusy ? 'Creating...' : 'Enter Room'}
                  </button>
                </div>
              </div>
            )}

            {exploreFlow === 'browse' && (
              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
                <div>
                  <label className="block text-xs font-medium uppercase tracking-widest text-slate-400 mb-2">
                    Course
                  </label>
                  <select
                    value={exploreSelectedCourse}
                    onChange={(event) => {
                      setExploreSelectedCourse(event.target.value);
                      setExploreSelectedRoomId('');
                    }}
                    className="w-full h-12 px-4 rounded-2xl border border-slate-200 text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-200"
                  >
                    <option value="">Select a course</option>
                    {EXPLORE_COURSES.map((course) => {
                      const count = exploreRooms.filter((room) => room.course_code === course).length;
                      return (
                        <option key={course} value={course}>
                          {course} ({count})
                        </option>
                      );
                    })}
                  </select>
                </div>

                {exploreSelectedCourse && (
                  <div className="space-y-3">
                    {exploreRooms
                      .filter((room) => room.course_code === exploreSelectedCourse)
                      .map((room) => (
                        <button
                          key={room.id}
                          onClick={() => setExploreSelectedRoomId(room.id)}
                          className={`w-full rounded-2xl border p-4 text-left transition ${
                            exploreSelectedRoomId === room.id ? 'border-indigo-200 bg-indigo-50/60' : 'border-slate-200 bg-white'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="text-slate-900 font-semibold">{room.room_name}</p>
                              <p className="text-slate-400 text-xs mt-1">
                                Host: {room.creator_name} · {new Date(room.created_at).toLocaleString()}
                              </p>
                            </div>
                            <span className="text-slate-500 text-xs uppercase tracking-widest">
                              {room.participant_count} in room
                            </span>
                          </div>
                        </button>
                      ))}
                    {exploreRooms.filter((room) => room.course_code === exploreSelectedCourse).length === 0 && (
                      <p className="text-slate-500 text-sm">No rooms in this course yet.</p>
                    )}
                  </div>
                )}

                <div className="flex justify-end">
                  <button
                    onClick={joinExploreRoom}
                    disabled={!exploreSelectedRoomId || exploreBusy}
                    className="px-5 py-2 rounded-2xl bg-slate-900 text-white text-xs font-bold uppercase tracking-widest hover:bg-slate-800 transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {exploreBusy ? 'Joining...' : 'Join Room'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
