const express = require('express');
const { body, validationResult } = require('express-validator');
const router = express.Router();

// Mock users storage (this should match the users array from auth.js in a real app)
const users = [];

// Get all users (admin only - implement proper auth middleware)
router.get('/', (req, res) => {
  try {
    const { limit = 10, offset = 0 } = req.query;
    
    // Remove passwords from response
    const safeUsers = users.map(user => {
      const { password, ...userWithoutPassword } = user;
      return userWithoutPassword;
    });

    // Sort by creation date (newest first)
    safeUsers.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    // Pagination
    const startIndex = parseInt(offset);
    const endIndex = startIndex + parseInt(limit);
    const paginatedUsers = safeUsers.slice(startIndex, endIndex);

    res.json({
      users: paginatedUsers,
      total: safeUsers.length,
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({
      error: 'Failed to fetch users',
      message: 'An error occurred while fetching users'
    });
  }
});

// Get single user by ID
router.get('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const user = users.find(user => user.id === id);

    if (!user) {
      return res.status(404).json({
        error: 'User not found',
        message: `User with ID ${id} does not exist`
      });
    }

    // Remove password from response
    const { password, ...userWithoutPassword } = user;

    res.json(userWithoutPassword);

  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({
      error: 'Failed to fetch user',
      message: 'An error occurred while fetching the user'
    });
  }
});

// Update user profile
router.put('/:id', [
  body('name').optional().trim().isLength({ min: 2 }).withMessage('Name must be at least 2 characters'),
  body('email').optional().isEmail().normalizeEmail()
], (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { id } = req.params;
    const { name, email } = req.body;

    const userIndex = users.findIndex(user => user.id === id);
    if (userIndex === -1) {
      return res.status(404).json({
        error: 'User not found',
        message: `User with ID ${id} does not exist`
      });
    }

    // Check if email is already taken by another user
    if (email && email !== users[userIndex].email) {
      const emailExists = users.some(user => user.email === email && user.id !== id);
      if (emailExists) {
        return res.status(409).json({
          error: 'Email already taken',
          message: 'Another user is already using this email address'
        });
      }
    }

    // Update user
    if (name) users[userIndex].name = name;
    if (email) users[userIndex].email = email;
    users[userIndex].updatedAt = new Date().toISOString();

    // Remove password from response
    const { password, ...userWithoutPassword } = users[userIndex];

    res.json({
      message: 'User updated successfully',
      user: userWithoutPassword
    });

  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({
      error: 'Failed to update user',
      message: 'An error occurred while updating the user'
    });
  }
});

// Delete user
router.delete('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const userIndex = users.findIndex(user => user.id === id);

    if (userIndex === -1) {
      return res.status(404).json({
        error: 'User not found',
        message: `User with ID ${id} does not exist`
      });
    }

    const deletedUser = users.splice(userIndex, 1)[0];
    
    // Remove password from response
    const { password, ...userWithoutPassword } = deletedUser;

    res.json({
      message: 'User deleted successfully',
      user: userWithoutPassword
    });

  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({
      error: 'Failed to delete user',
      message: 'An error occurred while deleting the user'
    });
  }
});

// Get user statistics
router.get('/:id/stats', (req, res) => {
  try {
    const { id } = req.params;
    const user = users.find(user => user.id === id);

    if (!user) {
      return res.status(404).json({
        error: 'User not found',
        message: `User with ID ${id} does not exist`
      });
    }

    // Mock statistics (replace with actual data from posts/comments)
    const stats = {
      totalPosts: 0,
      publishedPosts: 0,
      draftPosts: 0,
      totalViews: 0,
      joinedDate: user.createdAt,
      lastActive: user.updatedAt || user.createdAt
    };

    res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email
      },
      stats
    });

  } catch (error) {
    console.error('Get user stats error:', error);
    res.status(500).json({
      error: 'Failed to fetch user statistics',
      message: 'An error occurred while fetching user statistics'
    });
  }
});

module.exports = router;