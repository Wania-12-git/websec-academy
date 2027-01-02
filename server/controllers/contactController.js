const db = require('../config/database');

const cleanLine = value => typeof value === 'string'
  ? value.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim()
  : '';

const validId = value => /^[1-9]\d*$/.test(String(value ?? ''));

exports.submit = async (req, res) => {
  const { name, email, subject, message, website } = req.body || {};

  // Honeypot: quietly accept automated submissions without storing them.
  if (typeof website === 'string' && website.trim()) {
    return res.status(201).json({
      message: 'Your message has been received.'
    });
  }

  const senderName = cleanLine(name);
  const senderEmail = cleanLine(email).toLowerCase();
  const messageSubject = cleanLine(subject);

  const messageBody = typeof message === 'string'
    ? message
        .replace(/\r\n?/g, '\n')
        .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '')
        .trim()
    : '';

  if (
    senderName.length < 2 ||
    senderName.length > 100 ||
    senderEmail.length > 255 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(senderEmail) ||
    messageSubject.length < 3 ||
    messageSubject.length > 160 ||
    messageBody.length < 1 ||
    messageBody.length > 100000
  ) {
    return res.status(400).json({
      message: 'Check your name, email, subject, and message. The message must be 1-100000 characters.'
    });
  }

  await db.query(`
    INSERT INTO contact_messages (
      sender_name,
      sender_email,
      subject,
      message
    )
    VALUES ($1, $2, $3, $4)
  `, [
    senderName,
    senderEmail,
    messageSubject,
    messageBody
  ]);

  return res.status(201).json({
    message: 'Your message has been received. The WebSec Academy administrator can now review it.'
  });
};

exports.getMessages = async (req, res) => {
  const result = await db.query(`
    SELECT
      id,
      sender_name,
      sender_email,
      subject,
      message,
      status,
      created_at,
      updated_at
    FROM contact_messages
    ORDER BY created_at DESC, id DESC
    LIMIT 100
  `);

  res.json({ messages: result.rows });
};

exports.updateStatus = async (req, res) => {
  const { messageId } = req.params;
  const { status } = req.body || {};

  if (
    !validId(messageId) ||
    !['new', 'read', 'resolved'].includes(status)
  ) {
    return res.status(400).json({
      message: 'Choose a valid message and status.'
    });
  }

  const result = await db.query(`
    UPDATE contact_messages
    SET status = $1, updated_at = NOW()
    WHERE id = $2
    RETURNING id, status, updated_at
  `, [status, messageId]);

  if (!result.rowCount) {
    return res.status(404).json({
      message: 'Contact message not found.'
    });
  }

  return res.json({
    message: 'Contact message updated.',
    contactMessage: result.rows[0]
  });
};