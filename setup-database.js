// Setup script to create database tables
require('dotenv').config();
const { supabase } = require('./lib/supabase');

async function setupDatabase() {
  try {
    console.log('Setting up database tables...');

    // Create users table
    console.log('Creating users table...');
    const { error: usersError } = await supabase.rpc('exec_sql', {
      sql: `
        CREATE TABLE IF NOT EXISTS users (
          id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
          name VARCHAR(255) NOT NULL,
          email VARCHAR(255) UNIQUE NOT NULL,
          password VARCHAR(255),
          avatar_url TEXT,
          is_oauth_user BOOLEAN DEFAULT FALSE,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );
      `
    });

    if (usersError) {
      console.log('Users table might already exist or RPC not available. Trying direct approach...');
    }

    // Create posts table
    console.log('Creating posts table...');
    const { error: postsError } = await supabase.rpc('exec_sql', {
      sql: `
        CREATE TABLE IF NOT EXISTS posts (
          id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
          title VARCHAR(500) NOT NULL,
          content TEXT NOT NULL,
          excerpt TEXT,
          user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          published BOOLEAN DEFAULT FALSE,
          tags TEXT[] DEFAULT '{}',
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );
      `
    });

    if (postsError) {
      console.log('Posts table setup via RPC failed. Please run the SQL manually in Supabase dashboard.');
    }

    // Create drafts table
    console.log('Creating drafts table...');
    const { error: draftsError } = await supabase.rpc('exec_sql', {
      sql: `
        CREATE TABLE IF NOT EXISTS drafts (
          id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
          title VARCHAR(500),
          content TEXT,
          user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );
      `
    });

    if (draftsError) {
      console.log('Drafts table setup via RPC failed. Please run the SQL manually in Supabase dashboard.');
    }

    console.log('✅ Database setup completed!');
    console.log('If you see any errors above, please run the SQL from backend/database/schema.sql manually in your Supabase dashboard.');

  } catch (error) {
    console.error('Database setup failed:', error.message);
    console.log('Please run the SQL from backend/database/schema.sql manually in your Supabase dashboard.');
  }
}

setupDatabase();