// Simple in-memory data store (replace with actual database)

// Users storage
const users = [];

// Posts storage
let posts = [
    {
        id: '1',
        title: 'Welcome to Blogify',
        content: 'This is your first blog post. Start writing amazing content!',
        excerpt: 'This is your first blog post...',
        author: 'Admin',
        authorId: '1',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        published: true,
        tags: ['welcome', 'getting-started']
    }
];

// Helper functions
const findUserById = (id) => users.find(user => user.id === id);
const findUserByEmail = (email) => users.find(user => user.email === email);
const addUser = (user) => users.push(user);
const getAllUsers = () => users;

const findPostById = (id) => posts.find(post => post.id === id);
const addPost = (post) => posts.push(post);
const getAllPosts = () => posts;
const updatePost = (id, updatedPost) => {
    const index = posts.findIndex(post => post.id === id);
    if (index !== -1) {
        posts[index] = { ...posts[index], ...updatedPost };
        return posts[index];
    }
    return null;
};
const deletePost = (id) => {
    const index = posts.findIndex(post => post.id === id);
    if (index !== -1) {
        return posts.splice(index, 1)[0];
    }
    return null;
};

module.exports = {
    // User functions
    users,
    findUserById,
    findUserByEmail,
    addUser,
    getAllUsers,

    // Post functions
    posts,
    findPostById,
    addPost,
    getAllPosts,
    updatePost,
    deletePost
};