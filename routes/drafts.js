const express = require('express');
const { body, validationResult } = require('express-validator');
const { authenticateToken } = require('../middleware/auth');
const db = require('../services/supabase-database');
const router = express.Router();

// Validation middleware
const validateDraft = [
  body('title').optional().trim(),
  body('content').optional().trim()
];

// Get all drafts for authenticated user
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { limit = 10, offset = 0 } = req.query;
    
    const result = await db.getDraftsByUserId(req.user.userId, { 
      limit: parseInt(limit), 
      offset: parseInt(offset)
    });

    // Transform drafts to match frontend expectations
    const transformedDrafts = result.drafts.map(draft => ({
      id: draft.id,
      title: draft.title || 'Untitled Draft',
      content: draft.content || '',
      author: draft.users?.name || 'Unknown',
      authorId: draft.author_id, // Use author_id from your schema
      createdAt: draft.created_at,
      updatedAt: draft.updated_at
    }));

    res.json({
      drafts: transformedDrafts,
      total: result.total,
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

  } catch (error) {
    console.error('Get drafts error:', error);
    res.status(500).json({
      error: 'Failed to fetch drafts',
      message: 'An error occurred while fetching drafts'
    });
  }
});

// Get single draft by ID
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const draft = await db.getDraftById(id);

    if (!draft) {
      return res.status(404).json({
        error: 'Draft not found',
        message: `Draft with ID ${id} does not exist`
      });
    }

    // Check if user owns the draft
    if (draft.author_id !== parseInt(req.user.userId)) {
      return res.status(403).json({
        error: 'Access forbidden',
        message: 'You can only access your own drafts'
      });
    }

    // Transform draft to match frontend expectations
    const transformedDraft = {
      id: draft.id,
      title: draft.title || 'Untitled Draft',
      content: draft.content || '',
      author: draft.users?.name || 'Unknown',
      authorId: draft.author_id, // Use author_id from your schema
      createdAt: draft.created_at,
      updatedAt: draft.updated_at
    };

    res.json({
      draft: transformedDraft
    });

  } catch (error) {
    console.error('Get draft error:', error);
    res.status(500).json({
      error: 'Failed to fetch draft',
      message: 'An error occurred while fetching the draft'
    });
  }
});

// Create new draft
router.post('/', authenticateToken, validateDraft, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { title, content } = req.body;
    
    // Get user from token
    const user = await db.findUserById(req.user.userId);
    if (!user) {
      return res.status(401).json({
        error: 'User not found',
        message: 'Invalid user token'
      });
    }

    const draftData = {
      title: title || null,
      content: content || null,
      user_id: user.id // This will be mapped to author_id in the database service
    };

    const newDraft = await db.createDraft(draftData);

    // Transform draft to match frontend expectations
    const transformedDraft = {
      id: newDraft.id,
      title: newDraft.title || 'Untitled Draft',
      content: newDraft.content || '',
      author: newDraft.users?.name || user.name,
      authorId: newDraft.author_id, // Use author_id from your schema
      createdAt: newDraft.created_at,
      updatedAt: newDraft.updated_at
    };

    res.status(201).json({
      message: 'Draft created successfully',
      draft: transformedDraft
    });

  } catch (error) {
    console.error('Create draft error:', error);
    res.status(500).json({
      error: 'Failed to create draft',
      message: 'An error occurred while creating the draft'
    });
  }
});

// Update draft
router.put('/:id', authenticateToken, validateDraft, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { id } = req.params;
    const { title, content } = req.body;

    const existingDraft = await db.getDraftById(id);
    if (!existingDraft) {
      return res.status(404).json({
        error: 'Draft not found',
        message: `Draft with ID ${id} does not exist`
      });
    }

    // Check if user owns the draft
    if (existingDraft.author_id !== parseInt(req.user.userId)) {
      return res.status(403).json({
        error: 'Access forbidden',
        message: 'You can only edit your own drafts'
      });
    }

    const updates = {
      title: title !== undefined ? title : existingDraft.title,
      content: content !== undefined ? content : existingDraft.content
    };

    const updatedDraft = await db.updateDraft(id, updates);

    // Transform draft to match frontend expectations
    const transformedDraft = {
      id: updatedDraft.id,
      title: updatedDraft.title || 'Untitled Draft',
      content: updatedDraft.content || '',
      author: updatedDraft.users?.name || 'Unknown',
      authorId: updatedDraft.author_id, // Use author_id from your schema
      createdAt: updatedDraft.created_at,
      updatedAt: updatedDraft.updated_at
    };

    res.json({
      message: 'Draft updated successfully',
      draft: transformedDraft
    });

  } catch (error) {
    console.error('Update draft error:', error);
    res.status(500).json({
      error: 'Failed to update draft',
      message: 'An error occurred while updating the draft'
    });
  }
});

// Delete draft
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const existingDraft = await db.getDraftById(id);

    if (!existingDraft) {
      return res.status(404).json({
        error: 'Draft not found',
        message: `Draft with ID ${id} does not exist`
      });
    }

    // Check if user owns the draft
    if (existingDraft.author_id !== parseInt(req.user.userId)) {
      return res.status(403).json({
        error: 'Access forbidden',
        message: 'You can only delete your own drafts'
      });
    }

    const deletedDraft = await db.deleteDraft(id);

    res.json({
      message: 'Draft deleted successfully',
      draft: {
        id: deletedDraft.id,
        title: deletedDraft.title || 'Untitled Draft'
      }
    });

  } catch (error) {
    console.error('Delete draft error:', error);
    res.status(500).json({
      error: 'Failed to delete draft',
      message: 'An error occurred while deleting the draft'
    });
  }
});

// Publish draft as post
router.post('/:id/publish', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { published = true, tags = [] } = req.body;

    const draft = await db.getDraftById(id);
    if (!draft) {
      return res.status(404).json({
        error: 'Draft not found',
        message: `Draft with ID ${id} does not exist`
      });
    }

    // Check if user owns the draft
    if (draft.author_id !== parseInt(req.user.userId)) {
      return res.status(403).json({
        error: 'Access forbidden',
        message: 'You can only publish your own drafts'
      });
    }

    // Validate draft has required content
    if (!draft.title || !draft.content) {
      return res.status(400).json({
        error: 'Invalid draft',
        message: 'Draft must have both title and content to be published'
      });
    }

    // Generate excerpt from content
    const excerpt = draft.content.length > 150 
      ? draft.content.substring(0, 150) + '...' 
      : draft.content;

    // Create post from draft
    const postData = {
      title: draft.title,
      content: draft.content,
      excerpt,
      user_id: draft.author_id, // Use author_id from draft
      published,
      tags: Array.isArray(tags) ? tags : []
    };

    const newPost = await db.createPost(postData);

    // Delete the draft after successful publication
    await db.deleteDraft(id);

    // Transform post to match frontend expectations
    const transformedPost = {
      id: newPost.id,
      title: newPost.title,
      content: newPost.content,
      excerpt: newPost.excerpt,
      author: newPost.users?.name || 'Unknown',
      authorId: newPost.author_id, // Use author_id from your schema
      createdAt: newPost.created_at,
      updatedAt: newPost.updated_at,
      published: true, // Your schema doesn't have published field, default to true
      tags: [] // Your schema doesn't have tags field, default to empty array
    };

    res.status(201).json({
      message: 'Draft published successfully',
      post: transformedPost
    });

  } catch (error) {
    console.error('Publish draft error:', error);
    res.status(500).json({
      error: 'Failed to publish draft',
      message: 'An error occurred while publishing the draft'
    });
  }
});

module.exports = router;