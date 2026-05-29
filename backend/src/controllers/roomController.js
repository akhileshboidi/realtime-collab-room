const Room = require('../models/Room');

// Helper to generate unique room ID
const generateRoomId = () => {
  return Math.random().toString(36).substring(2, 10).toUpperCase();
};

// @desc    Create a new room
// @route   POST /api/rooms/create
// @access  Private
const createRoom = async (req, res) => {
  try {
    const { name } = req.body;
    
    if (!name) {
      return res.status(400).json({
        success: false,
        message: 'Please provide room name'
      });
    }
    
    const roomId = generateRoomId();
    
    const room = await Room.create({
      roomId,
      name,
      createdBy: req.user._id,
      participants: [{
        user: req.user._id,
        joinedAt: new Date()
      }]
    });
    
    res.status(201).json({
      success: true,
      room: {
        roomId: room.roomId,
        name: room.name,
        createdAt: room.createdAt
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Join a room
// @route   POST /api/rooms/join/:roomId
// @access  Private
const joinRoom = async (req, res) => {
  try {
    const { roomId } = req.params;
    
    const room = await Room.findOne({ roomId, isActive: true });
    
    if (!room) {
      return res.status(404).json({
        success: false,
        message: 'Room not found or inactive'
      });
    }
    
    // Check if user already in room
    const alreadyJoined = room.participants.some(
      p => p.user.toString() === req.user._id.toString()
    );
    
    if (!alreadyJoined) {
      room.participants.push({
        user: req.user._id,
        joinedAt: new Date()
      });
      await room.save();
    }
    
    // Populate participants with user details
    const populatedRoom = await Room.findOne({ roomId })
      .populate('participants.user', 'username email')
      .populate('createdBy', 'username email');
    
    res.status(200).json({
      success: true,
      room: populatedRoom
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get room details
// @route   GET /api/rooms/:roomId
// @access  Private
const getRoomDetails = async (req, res) => {
  try {
    const { roomId } = req.params;
    
    const room = await Room.findOne({ roomId })
      .populate('participants.user', 'username email')
      .populate('createdBy', 'username email');
    
    if (!room) {
      return res.status(404).json({
        success: false,
        message: 'Room not found'
      });
    }
    
    res.status(200).json({
      success: true,
      room
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// NO next() calls anywhere - these are simple route handlers

module.exports = { createRoom, joinRoom, getRoomDetails };