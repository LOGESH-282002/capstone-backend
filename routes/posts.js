const express = require('express');
const { body, validationResult } = require('express-validator');
const { authenticateToken } = require('../middleware/auth');
const db = require('../services/supabase-database');
const router = express.Router();

// Validation middleware
const validatePost = [
  body('title').trim().isLength({ min: 1 }).withMessage('Title is required'),
  body('content').trim().isLength({ min: 1 }).withMessage('Content is required'),
  body('published').optional().isBoolean()
];

// Get all posts
router.get('/', async (req, res) => {
  try {
    const { published, author, limit = 10, offset = 0 } = req.query;

    const result = await db.getAllPosts({
      limit: parseInt(limit),
      offset: parseInt(offset),
      published: published === 'true' ? true : published === 'false' ? false : undefined,
      author
    });

    // Transform posts to match frontend expectations
    const transformedPosts = result.posts.map(post => ({
      id: post.id,
      title: post.title,
      content: post.content,
      excerpt: post.excerpt,
      author: post.users?.name || 'Unknown',
      authorId: post.author_id, // Use author_id from your schema
      createdAt: post.created_at,
      updatedAt: post.updated_at,
      published: true, // Your schema doesn't have published field, default to true
      tags: [] // Your schema doesn't have tags field, default to empty array
    }));

    res.json({
      posts: transformedPosts,
      total: result.total,
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

  } catch (error) {
    console.error('Get posts error:', error);
    res.status(500).json({
      error: 'Failed to fetch posts',
      message: 'An error occurred while fetching posts'
    });
  }
});

// Get single post by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const post = await db.getPostById(id);

    if (!post) {
      return res.status(404).json({
        error: 'Post not found',
        message: `Post with ID ${id} does not exist`
      });
    }

    // Transform post to match frontend expectations
    const transformedPost = {
      id: post.id,
      title: post.title,
      content: post.content,
      excerpt: post.excerpt,
      author: post.users?.name || 'Unknown',
      authorId: post.author_id, // Use author_id from your schema
      createdAt: post.created_at,
      updatedAt: post.updated_at,
      published: true, // Your schema doesn't have published field, default to true
      tags: [] // Your schema doesn't have tags field, default to empty array
    };

    res.json(transformedPost);

  } catch (error) {
    console.error('Get post error:', error);
    res.status(500).json({
      error: 'Failed to fetch post',
      message: 'An error occurred while fetching the post'
    });
  }
});

// Create new post
router.post('/', authenticateToken, validatePost, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { title, content, published = false, tags = [] } = req.body;

    // Get user from token
    const user = await db.findUserById(req.user.userId);
    if (!user) {
      return res.status(401).json({
        error: 'User not found',
        message: 'Invalid user token'
      });
    }

    // Generate excerpt from content
    const excerpt = content.length > 150
      ? content.substring(0, 150) + '...'
      : content;

    const postData = {
      title,
      content,
      excerpt,
      user_id: user.id,
      published,
      tags: Array.isArray(tags) ? tags : []
    };

    const newPost = await db.createPost(postData);

    // Transform post to match frontend expectations
    const transformedPost = {
      id: newPost.id,
      title: newPost.title,
      content: newPost.content,
      excerpt: newPost.excerpt,
      author: newPost.users?.name || user.name,
      authorId: newPost.author_id, // Use author_id from your schema
      createdAt: newPost.created_at,
      updatedAt: newPost.updated_at,
      published: true, // Your schema doesn't have published field, default to true
      tags: [] // Your schema doesn't have tags field, default to empty array
    };

    res.status(201).json({
      message: 'Post created successfully',
      post: transformedPost
    });

  } catch (error) {
    console.error('Create post error:', error);
    res.status(500).json({
      error: 'Failed to create post',
      message: 'An error occurred while creating the post'
    });
  }
});

// Update post
router.put('/:id', authenticateToken, validatePost, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { id } = req.params;
    const { title, content, published, tags } = req.body;

    const existingPost = await db.getPostById(id);
    if (!existingPost) {
      return res.status(404).json({
        error: 'Post not found',
        message: `Post with ID ${id} does not exist`
      });
    }

    // Check if user owns the post
    if (existingPost.author_id !== parseInt(req.user.userId)) {
      return res.status(403).json({
        error: 'Access forbidden',
        message: 'You can only edit your own posts'
      });
    }

    // Generate new excerpt if content changed
    const excerpt = content.length > 150
      ? content.substring(0, 150) + '...'
      : content;

    const updates = {
      title,
      content,
      excerpt,
      published: published !== undefined ? published : existingPost.published,
      tags: tags !== undefined ? tags : existingPost.tags
    };

    const updatedPost = await db.updatePost(id, updates);

    // Transform post to match frontend expectations
    const transformedPost = {
      id: updatedPost.id,
      title: updatedPost.title,
      content: updatedPost.content,
      excerpt: updatedPost.excerpt,
      author: updatedPost.users?.name || 'Unknown',
      authorId: updatedPost.author_id, // Use author_id from your schema
      createdAt: updatedPost.created_at,
      updatedAt: updatedPost.updated_at,
      published: true, // Your schema doesn't have published field, default to true
      tags: [] // Your schema doesn't have tags field, default to empty array
    };

    res.json({
      message: 'Post updated successfully',
      post: transformedPost
    });

  } catch (error) {
    console.error('Update post error:', error);
    res.status(500).json({
      error: 'Failed to update post',
      message: 'An error occurred while updating the post'
    });
  }
});

// Delete post
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const existingPost = await db.getPostById(id);

    if (!existingPost) {
      return res.status(404).json({
        error: 'Post not found',
        message: `Post with ID ${id} does not exist`
      });
    }

    // Check if user owns the post
    if (existingPost.author_id !== parseInt(req.user.userId)) {
      return res.status(403).json({
        error: 'Access forbidden',
        message: 'You can only delete your own posts'
      });
    }

    const deletedPost = await db.deletePost(id);

    res.json({
      message: 'Post deleted successfully',
      post: {
        id: deletedPost.id,
        title: deletedPost.title
      }
    });

  } catch (error) {
    console.error('Delete post error:', error);
    res.status(500).json({
      error: 'Failed to delete post',
      message: 'An error occurred while deleting the post'
    });
  }
});

module.exports = router;