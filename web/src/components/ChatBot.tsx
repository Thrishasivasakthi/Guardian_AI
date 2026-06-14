import React, { useState, useRef, useEffect } from 'react';
import {
  Card, CardContent, Typography, TextField, IconButton, Box,
  Avatar, CircularProgress, Collapse,
} from '@mui/material';
import { Send, SmartToy, Close, Minimize, Maximize } from '@mui/icons-material';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

const ChatBot: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      role: 'assistant',
      content: "Hello! I'm your GUARDIAN AI assistant. I can help you with risk assessments, emergency procedures, insurance claims, and driving safety tips. How can I help you today?",
      timestamp: new Date().toISOString(),
    },
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async () => {
    if (!input.trim() || isTyping) return;
    const userMsg: Message = {
      id: crypto.randomUUID(),
      role: 'user',
      content: input.trim(),
      timestamp: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    try {
      const { data } = await axios.post('/api/ai/chat', { message: userMsg.content });
      const assistantMsg: Message = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: data.data?.response || "I'm sorry, I couldn't process that request. Please try again.",
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          content: 'I encountered an error processing your request. Please try again later.',
          timestamp: new Date().toISOString(),
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            style={{ position: 'fixed', bottom: 80, right: 20, zIndex: 1300, width: 380, maxWidth: 'calc(100vw - 40px)' }}
          >
            <Card sx={{ height: isMinimized ? 56 : 500, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
              <Box
                sx={{
                  p: 1.5, display: 'flex', alignItems: 'center', gap: 1,
                  bgcolor: 'primary.main', cursor: 'pointer',
                }}
                onClick={() => setIsMinimized(!isMinimized)}
              >
                <SmartToy sx={{ color: '#fff' }} />
                <Typography variant="subtitle1" fontWeight={600} color="#fff" sx={{ flex: 1 }}>
                  GUARDIAN AI Assistant
                </Typography>
                <IconButton size="small" onClick={(e) => { e.stopPropagation(); setIsMinimized(!isMinimized); }} sx={{ color: '#fff' }}>
                  {isMinimized ? <Maximize fontSize="small" /> : <Minimize fontSize="small" />}
                </IconButton>
                <IconButton size="small" onClick={(e) => { e.stopPropagation(); setIsOpen(false); }} sx={{ color: '#fff' }}>
                  <Close fontSize="small" />
                </IconButton>
              </Box>
              {!isMinimized && (
                <>
                  <CardContent sx={{ flex: 1, overflow: 'auto', py: 1, px: 2 }}>
                    {messages.map((msg) => (
                      <Box
                        key={msg.id}
                        sx={{
                          mb: 1.5,
                          display: 'flex',
                          justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start',
                        }}
                      >
                        <Box sx={{ display: 'flex', gap: 1, maxWidth: '85%' }}>
                          {msg.role === 'assistant' && (
                            <Avatar sx={{ width: 28, height: 28, bgcolor: 'primary.main', fontSize: 14 }}>
                              <SmartToy fontSize="small" />
                            </Avatar>
                          )}
                          <Box
                            sx={{
                              p: 1.5, borderRadius: 2,
                              bgcolor: msg.role === 'user' ? 'primary.main' : '#1e3048',
                              color: msg.role === 'user' ? '#fff' : 'text.primary',
                              fontSize: '0.85rem',
                              lineHeight: 1.5,
                            }}
                          >
                            {msg.content}
                          </Box>
                        </Box>
                      </Box>
                    ))}
                    {isTyping && (
                      <Box display="flex" alignItems="center" gap={1} sx={{ ml: 4 }}>
                        <CircularProgress size={16} />
                        <Typography variant="caption" color="text.secondary">Thinking...</Typography>
                      </Box>
                    )}
                    <div ref={messagesEndRef} />
                  </CardContent>
                  <Box sx={{ p: 1.5, borderTop: '1px solid #1e3048', display: 'flex', gap: 1 }}>
                    <TextField
                      fullWidth
                      size="small"
                      placeholder="Type a message..."
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
                      disabled={isTyping}
                    />
                    <IconButton color="primary" onClick={sendMessage} disabled={!input.trim() || isTyping}>
                      <Send />
                    </IconButton>
                  </Box>
                </>
              )}
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
      {!isOpen && (
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          style={{ position: 'fixed', bottom: 20, right: 20, zIndex: 1300 }}
        >
          <IconButton
            onClick={() => setIsOpen(true)}
            sx={{
              width: 60, height: 60, bgcolor: 'primary.main', color: '#fff',
              boxShadow: '0 4px 16px rgba(30,136,229,0.4)',
              '&:hover': { bgcolor: 'primary.dark' },
            }}
          >
            <SmartToy sx={{ fontSize: 28 }} />
          </IconButton>
        </motion.div>
      )}
    </>
  );
};

export default ChatBot;
