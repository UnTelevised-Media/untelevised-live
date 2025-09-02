# Authentication Setup Guide

This guide will help you set up the authentication system with Neon DB for UnTelevised Live.

## Prerequisites

1. **Neon DB Account**: Sign up at [neon.tech](https://neon.tech)
2. **Node.js**: Version 18 or higher
3. **Environment Variables**: Properly configured `.env` file

## Step 1: Set up Neon DB

1. Create a new project in Neon DB
2. Create a database (or use the default one)
3. Copy your connection string from the Neon dashboard

## Step 2: Configure Environment Variables

Create a `.env.local` file in your project root with the following:

```env
# Database Configuration (Neon DB)
DATABASE_URL=postgresql://username:password@ep-example.us-east-1.aws.neon.tech/neondb?sslmode=require

# Authentication
JWT_SECRET=your-super-secret-jwt-key-here-make-it-long-and-random
NEXTAUTH_SECRET=your-nextauth-secret-key
NEXTAUTH_URL=http://localhost:3000

# Other existing variables...
NODE_ENV=development
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

**Important**: 
- Replace the `DATABASE_URL` with your actual Neon DB connection string
- Generate a strong, random `JWT_SECRET` (at least 32 characters)
- Keep these secrets secure and never commit them to version control

## Step 3: Install Dependencies

```bash
npm install
```

## Step 4: Run Database Migrations

```bash
npm run db:push
```

This will create the necessary tables in your Neon DB database.

## Step 5: Start the Development Server

```bash
npm run dev
```

## Features Implemented

### ✅ User Registration
- Email and password-based registration
- Username and display name support
- Password hashing with bcrypt
- Input validation with Zod

### ✅ User Login
- Email and password authentication
- JWT-based sessions
- HTTP-only cookies for security
- Session validation and refresh

### ✅ User Management
- User roles (user, streamer, moderator, admin)
- User preferences and permissions
- Session management
- Secure logout

### ✅ UI Components
- Modern authentication modal
- Login and registration forms
- Password visibility toggle
- Loading states and error handling

## Database Schema

The authentication system uses the following main tables:

- **users**: User accounts with roles, preferences, and authentication data
- **user_sessions**: Active user sessions with expiration tracking

## Security Features

- **Password Hashing**: Uses bcrypt with salt rounds of 12
- **JWT Tokens**: Secure session tokens with expiration
- **HTTP-Only Cookies**: Prevents XSS attacks
- **Session Validation**: Server-side session verification
- **Input Validation**: Zod schemas for all user inputs

## API Endpoints

- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `GET /api/auth/sync-user` - Get current user session

## Usage

1. Click "Sign Up" to create a new account
2. Fill in email, username, and password
3. Click "Sign In" to log into an existing account
4. The system will automatically manage sessions and authentication state

## Troubleshooting

### Database Connection Issues
- Verify your `DATABASE_URL` is correct
- Ensure your Neon DB instance is running
- Check that your IP is whitelisted in Neon (if applicable)

### Authentication Not Working
- Check that `JWT_SECRET` is set in your environment
- Verify cookies are being set (check browser dev tools)
- Ensure the database tables were created properly

### Migration Issues
- Run `npm run db:push` to sync your schema
- Check the Drizzle logs for any errors
- Verify your database permissions

## Next Steps

- Integrate with Stack Auth for OAuth providers (Google, GitHub, etc.)
- Add email verification
- Implement password reset functionality
- Add two-factor authentication
- Set up role-based access control throughout the app

## Support

If you encounter any issues, check the console logs and ensure all environment variables are properly configured.
