const express = require('express');
const { createRoom, joinRoom, getRoomDetails } = require('../controllers/roomController');
const { protect } = require('../middleware/auth');
const router = express.Router();

// IMPORTANT: Specific routes MUST come before dynamic routes
router.post('/create', protect, createRoom);
router.post('/join/:roomId', protect, joinRoom);  // This must come BEFORE /:roomId
router.get('/:roomId', protect, getRoomDetails);   // This catches all :roomId params

module.exports = router;