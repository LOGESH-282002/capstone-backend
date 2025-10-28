// Fallback in-memory database when Supabase tables don't exist
const { v4: uuidv4 } = require('uuid');

// In-memory storage
let users = [];
let posts = [
  {
    id: uuidv4(),
    title: 'Welcome to Blogify',
    content: 'This is your first blog post. Start writing amazing content!',
    excerpt: 'This is your first blog post...',
    user_id: 'admin-user',
    published: true,
    tags: ['welcome', 'getting-started'],
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  }
];
let drafts = [];

class FallbackDatabaseService {
  // User operations
  async createUser(userData) {
    const newUser = {
      id: uuidv4(),
      ...userData,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    users.push(newUser);
    return newUser;
  }

  async findUserByEmail(email) {
    return users.find(user => user.email === email) || null;
  }

  async findUserById(id) {
    return users.find(user => user.id === id) || null;
  }

  async updateUser(id, updates) {
    const userIndex = users.findIndex(user => user.id === id);
    if (userIndex === -1) return null;
    
    users[userIndex] = {
      ...users[userIndex],
      ...updates,
      updated_at: new Date().toISOString()
    };
    return users[userIndex];
  }

  // Post operations
  async createPost(postData) {
    const user = await this.findUserById(postData.user_id);
    const newPost = {
      id: uuidv4(),
      ...postData,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      users: user ? { id: user.id, name: user.name, email: user.email } : null
    };
    posts.push(newPost);
    return newPost;
  }

  async getAllPosts(options = {}) {
    const { limit = 10, offset = 0, published, author } = options;
    
    let filteredPosts = [...posts];

    if (published !== undefined) {
      filteredPosts = filteredPosts.filter(post => post.published === published);
    }

    if (author) {
      filteredPosts = filteredPosts.filter(post => 
        post.users?.name?.toLowerCase().includes(author.toLowerCase())
      );
    }

    // Sort by creation date (newest first)
    filteredPosts.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

    // Add user data to posts
    const postsWithUsers = filteredPosts.map(post => ({
      ...post,
      users: post.users || { id: post.user_id, name: 'Unknown', email: '' }
    }));

    // Pagination
    const paginatedPosts = postsWithUsers.slice(offset, offset + limit);

    return { posts: paginatedPosts, total: filteredPosts.length };
  }

  async getPostById(id) {
    const post = posts.find(post => post.id === id);
    if (!post) return null;

    const user = await this.findUserById(post.user_id);
    return {
      ...post,
      users: user ? { id: user.id, name: user.name, email: user.email } : null
    };
  }

  async updatePost(id, updates) {
    const postIndex = posts.findIndex(post => post.id === id);
    if (postIndex === -1) return null;
    
    posts[postIndex] = {
      ...posts[postIndex],
      ...updates,
      updated_at: new Date().toISOString()
    };

    const user = await this.findUserById(posts[postIndex].user_id);
    return {
      ...posts[postIndex],
      users: user ? { id: user.id, name: user.name, email: user.email } : null
    };
  }

  async deletePost(id) {
    const postIndex = posts.findIndex(post => post.id === id);
    if (postIndex === -1) return null;
    
    return posts.splice(postIndex, 1)[0];
  }

  // Draft operations
  async createDraft(draftData) {
    const user = await this.findUserById(draftData.user_id);
    const newDraft = {
      id: uuidv4(),
      ...draftData,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      users: user ? { id: user.id, name: user.name, email: user.email } : null
    };
    drafts.push(newDraft);
    return newDraft;
  }

  async getDraftsByUserId(userId, options = {}) {
    const { limit = 10, offset = 0 } = options;
    
    let userDrafts = drafts.filter(draft => draft.user_id === userId);
    userDrafts.sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at));

    const paginatedDrafts = userDrafts.slice(offset, offset + limit);
    
    return { drafts: paginatedDrafts, total: userDrafts.length };
  }

  async getDraftById(id) {
    const draft = drafts.find(draft => draft.id === id);
    if (!draft) return null;

    const user = await this.findUserById(draft.user_id);
    return {
      ...draft,
      users: user ? { id: user.id, name: user.name, email: user.email } : null
    };
  }

  async updateDraft(id, updates) {
    const draftIndex = drafts.findIndex(draft => draft.id === id);
    if (draftIndex === -1) return null;
    
    drafts[draftIndex] = {
      ...drafts[draftIndex],
      ...updates,
      updated_at: new Date().toISOString()
    };

    const user = await this.findUserById(drafts[draftIndex].user_id);
    return {
      ...drafts[draftIndex],
      users: user ? { id: user.id, name: user.name, email: user.email } : null
    };
  }

  async deleteDraft(id) {
    const draftIndex = drafts.findIndex(draft => draft.id === id);
    if (draftIndex === -1) return null;
    
    return drafts.splice(draftIndex, 1)[0];
  }
}

module.exports = new FallbackDatabaseService();