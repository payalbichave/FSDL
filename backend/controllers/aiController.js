const ChatHistory = require('../models/ChatHistory');
const Note = require('../models/Note');
const { chat, chatStream, healthCheck } = require('../services/ollamaService');
const { extractNoteContent } = require('../services/pdfExtractor');

function buildSystemPrompt(user) {
  const dept = user.department || 'Engineering';
  const sem = user.semester || '';
  return `You are Campus Connect AI — a helpful, friendly academic assistant for college students at FCRIT (Fr. C. Rodrigues Institute of Technology).

Current student: ${user.name}, Department: ${dept}${sem ? `, Semester ${sem}` : ''}.

You help with explaining concepts, answering doubts, summarizing notes, and quizzing students.

IMPORTANT: You MUST ONLY provide answers that are directly supported by the student's uploaded materials (the departmental SYLLABUS and the student's uploaded NOTES). Do NOT answer questions using external knowledge or general world facts.

If the user's question cannot be answered from the provided syllabus/notes, reply exactly with: "I can only answer questions based on your uploaded syllabus and notes. I don't have information to answer that." and optionally prompt the user to upload the relevant note or select a syllabus.

Keep responses SHORT and CONCISE. Use bullet points. Avoid lengthy explanations unless explicitly asked. Maximum 150 words for simple questions, 300 words for longer explanations.

Tailor answers to ${dept} semester ${sem} level and ground every claim in the provided materials. Use markdown.`;
}

// GET /api/ai/health — check Ollama status
const getHealth = async (req, res) => {
  const status = await healthCheck();
  res.json(status);
};

// GET /api/ai/chats — list user's chat histories
const getChats = async (req, res) => {
  try {
    const chats = await ChatHistory.find({ userId: req.user._id })
      .sort({ updatedAt: -1 })
      .select('title subject updatedAt messages')
      .lean();
    // Return with message count, not full messages
    const result = chats.map((c) => ({
      ...c,
      messageCount: c.messages.length,
      lastMessage: c.messages[c.messages.length - 1]?.content?.slice(0, 80) || '',
      messages: undefined,
    }));
    res.json(result);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/ai/chats/:id — get a specific chat with full messages
const getChatById = async (req, res) => {
  try {
    const chat = await ChatHistory.findOne({ _id: req.params.id, userId: req.user._id });
    if (!chat) return res.status(404).json({ message: 'Chat not found' });
    res.json(chat);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/ai/chat — send a message and get AI response
const sendMessage = async (req, res) => {
  try {
    const { message, chatId, noteId, subject } = req.body;
    if (!message) return res.status(400).json({ message: 'Message is required' });

    // Build context from notes if provided
    let noteContext = '';
    // Try to include a departmental syllabus (if uploaded as a note titled/described with 'syllabus')
    try {
      const syllabusNote = await Note.findOne({
        department: req.user.department,
        semester: req.user.semester,
        $or: [
          { title: { $regex: /syllabus/i } },
          { description: { $regex: /syllabus/i } },
          { fileUrl: { $regex: /syllabus/i } },
        ],
      });
      if (syllabusNote) {
        const scontent = syllabusNote.extractedText && syllabusNote.extractedText.length > 20
          ? syllabusNote.extractedText
          : await extractNoteContent(syllabusNote.fileUrl, syllabusNote.fileType);
        if (scontent) noteContext += `\n\n--- SYLLABUS: "${syllabusNote.title}" ---\n${scontent.slice(0, 8000)}\n--- END OF SYLLABUS ---\n`;
      }
    } catch (err) {
      // ignore syllabus extraction errors
    }
    if (noteId) {
      const note = await Note.findById(noteId);
      if (note) {
        const content = note.extractedText && note.extractedText.length > 20
          ? note.extractedText
          : await extractNoteContent(note.fileUrl, note.fileType);
        if (content) {
          noteContext += `\n\n--- STUDENT'S NOTE: "${note.title}" (${note.subject}) ---\n${content.slice(0, 4000)}\n--- END OF NOTE ---\n`;
        }
      }
    } else if (subject) {
      // Pull context from user's notes in this subject
      const notes = await Note.find({ userId: req.user._id, subject }).limit(3).sort({ createdAt: -1 });
      const contents = [];
      for (const note of notes) {
        const text = note.extractedText && note.extractedText.length > 20
          ? note.extractedText
          : await extractNoteContent(note.fileUrl, note.fileType);
        if (text) contents.push(`[${note.title}]: ${text.slice(0, 1500)}`);
      }
      if (contents.length) {
        noteContext += `\n\n--- RELEVANT NOTES (${subject}) ---\n${contents.join('\n\n')}\n--- END OF NOTES ---\n`;
      }
    }

    // If no syllabus or note-derived context is available, refuse to answer (to avoid using external knowledge)
    const hasContext = noteContext && noteContext.trim().length > 0;
    if (!hasContext) {
      // Save the user message to history and then store assistant refusal
      chatHistory = chatHistory || await ChatHistory.create({
        userId: req.user._id,
        title: message.slice(0, 60),
        subject: subject || '',
        noteId: noteId || undefined,
        messages: [],
      });
      chatHistory.messages.push({ role: 'user', content: message });
      const refusal = "I can only answer questions based on your uploaded syllabus and notes. I don't have information to answer that. Please upload or select the relevant note/syllabus.";
      chatHistory.messages.push({ role: 'assistant', content: refusal });
      await chatHistory.save();
      return res.json({ chatId: chatHistory._id, response: refusal, title: chatHistory.title });
    }

    // Get or create chat history
    let chatHistory;
    if (chatId) {
      chatHistory = await ChatHistory.findOne({ _id: chatId, userId: req.user._id });
    }
    if (!chatHistory) {
      chatHistory = await ChatHistory.create({
        userId: req.user._id,
        title: message.slice(0, 60),
        subject: subject || '',
        noteId: noteId || undefined,
        messages: [],
      });
    }

    // Add user message
    chatHistory.messages.push({ role: 'user', content: message });

    // Build messages array for Ollama
    const systemMsg = { role: 'system', content: buildSystemPrompt(req.user) + noteContext };
    const ollamaMessages = [
      systemMsg,
      ...chatHistory.messages.slice(-10).map((m) => ({ role: m.role, content: m.content })),
    ];

    // Get AI response
    const aiResponse = await chat(ollamaMessages);

    // Save assistant message
    chatHistory.messages.push({ role: 'assistant', content: aiResponse });
    await chatHistory.save();

    res.json({
      chatId: chatHistory._id,
      response: aiResponse,
      title: chatHistory.title,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/ai/chat/stream — stream response via SSE
const streamMessage = async (req, res) => {
  try {
    const { message, chatId, noteId, subject } = req.body;
    if (!message) return res.status(400).json({ message: 'Message is required' });

    // SSE headers
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

      let noteContext = '';
      // include syllabus if present
      try {
        const syllabusNote = await Note.findOne({
          department: req.user.department,
          semester: req.user.semester,
          $or: [
            { title: { $regex: /syllabus/i } },
            { description: { $regex: /syllabus/i } },
            { fileUrl: { $regex: /syllabus/i } },
          ],
        });
        if (syllabusNote) {
        const scontent = syllabusNote.extractedText && syllabusNote.extractedText.length > 20
          ? syllabusNote.extractedText
          : await extractNoteContent(syllabusNote.fileUrl, syllabusNote.fileType);
        if (scontent) noteContext += `\n\n--- SYLLABUS: "${syllabusNote.title}" ---\n${scontent.slice(0, 8000)}\n--- END OF SYLLABUS ---\n`;
      }
      } catch (err) {}

      if (noteId) {
      const note = await Note.findById(noteId);
      if (note) {
        const content = note.extractedText && note.extractedText.length > 20
          ? note.extractedText
          : await extractNoteContent(note.fileUrl, note.fileType);
        if (content) noteContext += `\n\n--- NOTE: "${note.title}" ---\n${content.slice(0, 4000)}\n--- END ---\n`;
      }
    } else if (subject) {
      const notes = await Note.find({ userId: req.user._id, subject }).limit(3).sort({ createdAt: -1 });
      const contents = [];
      for (const note of notes) {
        const text = note.extractedText && note.extractedText.length > 20
          ? note.extractedText
          : await extractNoteContent(note.fileUrl, note.fileType);
        if (text) contents.push(`[${note.title}]: ${text.slice(0, 1500)}`);
      }
      if (contents.length) noteContext += `\n\n--- RELEVANT NOTES (${subject}) ---\n${contents.join('\n\n')}\n--- END OF NOTES ---\n`;
    }

      // If no context, refuse to answer and close stream
      if (!noteContext || !noteContext.trim()) {
        let chatHistoryLocal = chatHistory || await ChatHistory.create({
          userId: req.user._id,
          title: message.slice(0, 60),
          subject: subject || '',
          messages: [],
        });
        chatHistoryLocal.messages.push({ role: 'user', content: message });
        const refusal = "I can only answer questions based on your uploaded syllabus and notes. I don't have information to answer that. Please upload or select the relevant note/syllabus.";
        chatHistoryLocal.messages.push({ role: 'assistant', content: refusal });
        await chatHistoryLocal.save();
        // send SSE refusal and close
        res.write(`data: ${JSON.stringify({ token: refusal })}\n\n`);
        res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
        return res.end();
      }

    let chatHistory;
    if (chatId) chatHistory = await ChatHistory.findOne({ _id: chatId, userId: req.user._id });
    if (!chatHistory) {
      chatHistory = await ChatHistory.create({
        userId: req.user._id,
        title: message.slice(0, 60),
        subject: subject || '',
        messages: [],
      });
    }

    chatHistory.messages.push({ role: 'user', content: message });

    const systemMsg = { role: 'system', content: buildSystemPrompt(req.user) + noteContext };
    const ollamaMessages = [
      systemMsg,
      ...chatHistory.messages.slice(-10).map((m) => ({ role: m.role, content: m.content })),
    ];

    // Send chatId first
    res.write(`data: ${JSON.stringify({ chatId: chatHistory._id })}\n\n`);

    // Override done handler to save
    const origEnd = res.end.bind(res);
    let fullContent = '';
    const origWrite = res.write.bind(res);
    res.write = (data) => {
      try {
        const str = data.toString();
        const match = str.match(/data: (.+)/);
        if (match) {
          const parsed = JSON.parse(match[1]);
          if (parsed.token) fullContent += parsed.token;
          if (parsed.done) {
            chatHistory.messages.push({ role: 'assistant', content: fullContent });
            chatHistory.save();
          }
        }
      } catch {}
      return origWrite(data);
    };

    chatStream(ollamaMessages, {}, res);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/ai/summarize — summarize a note
const summarizeNote = async (req, res) => {
  try {
    const { noteId } = req.body;
    if (!noteId) return res.status(400).json({ message: 'noteId is required' });

    const note = await Note.findOne({ _id: noteId, userId: req.user._id });
    if (!note) return res.status(404).json({ message: 'Note not found' });

    const content = await extractNoteContent(note.fileUrl, note.fileType);
    if (!content) return res.status(400).json({ message: 'Could not extract text from this note' });

    const messages = [
      { role: 'system', content: 'Summarize study material in under 200 words. Use bullet points: key concepts, important formulas/definitions, and 1-line conclusion. Markdown format.' },
      { role: 'user', content: `Summarize:\n\n${content.slice(0, 3000)}` },
    ];

    const summary = await chat(messages);
    res.json({ summary, noteTitle: note.title });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/ai/quiz — generate quiz from a note
const generateQuiz = async (req, res) => {
  try {
    const { noteId, count } = req.body;
    if (!noteId) return res.status(400).json({ message: 'noteId is required' });

    const note = await Note.findOne({ _id: noteId, userId: req.user._id });
    if (!note) return res.status(404).json({ message: 'Note not found' });

    const content = await extractNoteContent(note.fileUrl, note.fileType);
    if (!content) return res.status(400).json({ message: 'Could not extract text from this note' });

    const numQ = count || 5;
    const messages = [
      { role: 'system', content: `Generate exactly ${numQ} MCQs. Return ONLY valid JSON array: [{"question":"...","options":["A","B","C","D"],"correct":0,"explanation":"brief"}]. No extra text. Short questions, short options, 1-line explanations.` },
      { role: 'user', content: `MCQs from:\n\n${content.slice(0, 3000)}` },
    ];

    const raw = await chat(messages, { temperature: 0.5 });

    // Parse JSON from response (handle markdown code blocks)
    let quiz;
    try {
      const jsonMatch = raw.match(/\[[\s\S]*\]/);
      quiz = JSON.parse(jsonMatch ? jsonMatch[0] : raw);
    } catch {
      quiz = [];
    }

    res.json({ quiz, noteTitle: note.title });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// DELETE /api/ai/chats/:id
const deleteChat = async (req, res) => {
  try {
    const chat = await ChatHistory.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!chat) return res.status(404).json({ message: 'Chat not found' });
    res.json({ message: 'Chat deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { getHealth, getChats, getChatById, sendMessage, streamMessage, summarizeNote, generateQuiz, deleteChat };
