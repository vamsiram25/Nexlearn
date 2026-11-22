import { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { liveClassesApi } from '../services/api';
import { useAuthStore } from '../stores/authStore';
import { LiveClass, ChatMessage } from '../types';
import { io, Socket } from 'socket.io-client';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import {
  ArrowLeft, Mic, MicOff, Video, VideoOff, MonitorUp,
  PhoneOff, Send, Users, MessageSquare, Radio
} from 'lucide-react';

export default function LiveClassRoom() {
  const { id } = useParams<{ id: string }>();
  const { user, token } = useAuthStore();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [muted, setMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);
  const [participants, setParticipants] = useState(1);
  const [activeTab, setActiveTab] = useState<'chat' | 'people'>('chat');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { data } = useQuery({
    queryKey: ['live-class', id],
    queryFn: () => liveClassesApi.getById(id!),
    enabled: !!id,
  });

  const liveClass: LiveClass | undefined = data?.data?.data;

  useEffect(() => {
    if (!token || !id) return;
    const sock = io('/', { auth: { token } });
    setSocket(sock);

    sock.on('connect', () => {
      sock.emit('join-room', liveClass?.roomId || id);
      toast.success('Connected to live class!');
    });

    sock.on('new-message', (msg: ChatMessage) => {
      setMessages((prev) => [...prev, msg]);
    });

    sock.on('user-joined', () => {
      setParticipants((p) => p + 1);
    });

    sock.on('user-left', () => {
      setParticipants((p) => Math.max(1, p - 1));
    });

    return () => {
      sock.emit('leave-room', liveClass?.roomId || id);
      sock.disconnect();
    };
  }, [token, id, liveClass?.roomId]);

  useEffect(() => {
    // Load existing messages from API
    if (liveClass?.chatMessages) {
      setMessages(liveClass.chatMessages);
    }
  }, [liveClass]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = () => {
    if (!chatInput.trim() || !socket || !id || !liveClass) return;
    socket.emit('chat-message', {
      roomId: liveClass.roomId,
      content: chatInput.trim(),
      liveClassId: id,
    });
    setChatInput('');
  };

  if (!liveClass) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col">
      {/* Top bar */}
      <div className="bg-gray-800 border-b border-gray-700 px-4 h-14 flex items-center gap-4">
        <Link to="/live-classes" className="text-gray-400 hover:text-white flex items-center gap-1 text-sm">
          <ArrowLeft className="w-4 h-4" /> Back
        </Link>
        <div className="flex-1">
          <h1 className="text-white font-semibold truncate">{liveClass.title}</h1>
          <div className="flex items-center gap-2 text-xs text-gray-400">
            <span className={`flex items-center gap-1 ${liveClass.status === 'LIVE' ? 'text-green-400' : 'text-gray-400'}`}>
              <Radio className="w-3 h-3" /> {liveClass.status}
            </span>
            <span>• {liveClass.course?.title}</span>
          </div>
        </div>
        <div className="flex items-center gap-2 text-sm text-gray-400">
          <Users className="w-4 h-4" /> {participants}
        </div>
      </div>

      {/* Main */}
      <div className="flex flex-1 overflow-hidden">
        {/* Video area */}
        <div className="flex-1 flex flex-col">
          <div className="flex-1 bg-black flex items-center justify-center relative">
            <div className="text-center text-white">
              <div className="w-32 h-32 rounded-full bg-gray-700 flex items-center justify-center mx-auto mb-6">
                <Video className="w-16 h-16 text-gray-400" />
              </div>
              <div className="flex items-center gap-2 justify-center mb-2">
                {liveClass.status === 'LIVE' && (
                  <span className="flex items-center gap-1.5 bg-red-500 text-white text-xs font-bold px-3 py-1 rounded-full">
                    <span className="w-2 h-2 bg-white rounded-full animate-pulse" /> LIVE
                  </span>
                )}
              </div>
              <h2 className="text-xl font-semibold">{liveClass.instructor?.name}</h2>
              <p className="text-gray-400 text-sm mt-1">{liveClass.title}</p>
              {liveClass.status === 'SCHEDULED' && (
                <p className="text-gray-500 text-sm mt-3">
                  Starts {format(new Date(liveClass.scheduledAt), 'MMM d at h:mm a')}
                </p>
              )}
              {liveClass.status === 'ENDED' && (
                <p className="text-yellow-400 text-sm mt-3">This class has ended.</p>
              )}
            </div>
          </div>

          {/* Controls */}
          <div className="bg-gray-800 border-t border-gray-700 h-16 flex items-center justify-center gap-4">
            <button onClick={() => setMuted(!muted)}
              className={`w-11 h-11 rounded-full flex items-center justify-center transition-colors ${muted ? 'bg-red-600 hover:bg-red-700' : 'bg-gray-600 hover:bg-gray-500'}`}>
              {muted ? <MicOff className="w-5 h-5 text-white" /> : <Mic className="w-5 h-5 text-white" />}
            </button>
            <button onClick={() => setCameraOff(!cameraOff)}
              className={`w-11 h-11 rounded-full flex items-center justify-center transition-colors ${cameraOff ? 'bg-red-600 hover:bg-red-700' : 'bg-gray-600 hover:bg-gray-500'}`}>
              {cameraOff ? <VideoOff className="w-5 h-5 text-white" /> : <Video className="w-5 h-5 text-white" />}
            </button>
            <button className="w-11 h-11 rounded-full bg-gray-600 hover:bg-gray-500 flex items-center justify-center transition-colors">
              <MonitorUp className="w-5 h-5 text-white" />
            </button>
            <Link to="/live-classes"
              className="w-11 h-11 rounded-full bg-red-600 hover:bg-red-700 flex items-center justify-center transition-colors">
              <PhoneOff className="w-5 h-5 text-white" />
            </Link>
          </div>
        </div>

        {/* Sidebar */}
        <div className="w-80 bg-gray-800 flex-shrink-0 flex flex-col border-l border-gray-700">
          {/* Tabs */}
          <div className="flex border-b border-gray-700">
            {(['chat', 'people'] as const).map((t) => (
              <button key={t} onClick={() => setActiveTab(t)}
                className={`flex-1 py-3 text-sm font-medium transition-colors flex items-center justify-center gap-1.5 ${activeTab === t ? 'text-white border-b-2 border-primary-500' : 'text-gray-400 hover:text-gray-200'}`}>
                {t === 'chat' ? <><MessageSquare className="w-4 h-4" /> Chat</> : <><Users className="w-4 h-4" /> People ({participants})</>}
              </button>
            ))}
          </div>

          {activeTab === 'chat' ? (
            <>
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {messages.length === 0 && (
                  <div className="text-center text-gray-500 text-sm mt-8">
                    <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-30" />
                    No messages yet. Say hello!
                  </div>
                )}
                {messages.map((msg) => (
                  <div key={msg.id} className={`flex gap-2 ${msg.userId === user?.id ? 'flex-row-reverse' : ''}`}>
                    <div className="w-7 h-7 rounded-full bg-primary-600 flex items-center justify-center text-white text-xs font-medium flex-shrink-0">
                      {msg.user?.name?.[0]}
                    </div>
                    <div className={`max-w-[80%] ${msg.userId === user?.id ? 'items-end' : 'items-start'} flex flex-col`}>
                      <span className="text-xs text-gray-500 mb-1">{msg.user?.name}</span>
                      <div className={`px-3 py-2 rounded-xl text-sm break-words ${msg.userId === user?.id ? 'bg-primary-600 text-white rounded-tr-sm' : 'bg-gray-700 text-gray-200 rounded-tl-sm'}`}>
                        {msg.content}
                      </div>
                    </div>
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>
              <div className="p-3 border-t border-gray-700">
                <div className="flex gap-2">
                  <input
                    className="flex-1 bg-gray-700 text-white rounded-lg px-3 py-2 text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500"
                    placeholder="Type a message…"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
                  />
                  <button onClick={sendMessage} disabled={!chatInput.trim()}
                    className="w-9 h-9 bg-primary-600 hover:bg-primary-700 disabled:opacity-40 rounded-lg flex items-center justify-center transition-colors">
                    <Send className="w-4 h-4 text-white" />
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 p-4">
              <div className="flex items-center gap-3 p-3 bg-gray-700 rounded-lg mb-2">
                <div className="w-8 h-8 rounded-full bg-primary-600 flex items-center justify-center text-white text-sm font-medium">
                  {liveClass.instructor?.name?.[0]}
                </div>
                <div>
                  <div className="text-white text-sm font-medium">{liveClass.instructor?.name}</div>
                  <div className="text-xs text-primary-400">Instructor</div>
                </div>
              </div>
              <div className="flex items-center gap-3 p-3 bg-gray-700 rounded-lg">
                <div className="w-8 h-8 rounded-full bg-gray-500 flex items-center justify-center text-white text-sm font-medium">
                  {user?.name?.[0]}
                </div>
                <div>
                  <div className="text-white text-sm font-medium">{user?.name} (You)</div>
                  <div className="text-xs text-gray-400">Student</div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
