# OAuth Setup Guide - Google & Microsoft

This guide will walk you through setting up Google and Microsoft OAuth authentication for your Next.js application.

## 🔧 Current Implementation Status

✅ **COMPLETED:**
- NextAuth.js configuration with OAuth providers
- Google and Microsoft provider setup in code
- Beautiful OAuth buttons in sign-in page
- Environment variable placeholders
- Session management and callbacks

🎯 **YOUR TASK:**
- Set up OAuth apps in Google and Microsoft consoles
- Replace placeholder environment variables with real credentials
- Test OAuth flows

## 🟦 Google OAuth Setup

### Step 1: Google Cloud Console Setup

1. **Go to Google Cloud Console**: https://console.cloud.google.com/
2. **Create or Select Project**: Choose existing project or create new one
3. **Enable Google+ API**:
   - Go to "APIs & Services" > "Library"
   - Search for "Google+ API" and enable it
4. **Create Credentials**:
   - Go to "APIs & Services" > "Credentials"
   - Click "Create Credentials" > "OAuth client ID"
   - Choose "Web application"

### Step 2: Configure OAuth Client

**Application Name**: `RAG Document Assistant`

**Authorized JavaScript Origins**:
```
http://localhost:3000
http://localhost
https://your-production-domain.com
```

**Authorized Redirect URIs**:
```
http://localhost:3000/api/auth/callback/google
http://localhost/api/auth/callback/google
https://your-production-domain.com/api/auth/callback/google
```

### Step 3: Update Environment Variables

Replace in `.env.local`:
```bash
GOOGLE_CLIENT_ID="your-actual-google-client-id"
GOOGLE_CLIENT_SECRET="your-actual-google-client-secret"
```

## 🟩 Microsoft OAuth Setup

### Step 1: Azure App Registration

1. **Go to Azure Portal**: https://portal.azure.com/
2. **Navigate to App Registrations**:
   - Search for "App registrations" in the top search bar
   - Click "New registration"

### Step 2: Register Application

**Name**: `RAG Document Assistant`
**Supported Account Types**: Choose one:
- `Accounts in any organizational directory and personal Microsoft accounts` (Most permissive)
- `Personal Microsoft accounts only` (Personal accounts only)
- `Accounts in this organizational directory only` (Single tenant)

**Redirect URI**:
- Platform: `Web`
- URI: `http://localhost:3000/api/auth/callback/microsoft-entra-id`

### Step 3: Configure Application

After registration:

1. **Get Application (Client) ID**:
   - Copy from the Overview page

2. **Create Client Secret**:
   - Go to "Certificates & secrets"
   - Click "New client secret"
   - Set description: "NextAuth Secret"
   - Set expiration: 24 months (recommended)
   - Copy the secret VALUE (not the ID)

3. **Add Additional Redirect URIs**:
   - Go to "Authentication"
   - Add more redirect URIs:
     ```
     http://localhost/api/auth/callback/microsoft-entra-id
     https://your-production-domain.com/api/auth/callback/microsoft-entra-id
     ```

4. **Configure Token Settings** (Optional but recommended):
   - In "Authentication" section
   - Under "Implicit grant and hybrid flows"
   - Check "ID tokens" for better compatibility

### Step 4: Update Environment Variables

Replace in `.env.local`:
```bash
MICROSOFT_CLIENT_ID="your-actual-microsoft-client-id"
MICROSOFT_CLIENT_SECRET="your-actual-microsoft-client-secret"
```

## 🚀 Testing OAuth Flows

### Before Testing (Required):

1. **Set Environment Variables**: Replace all placeholder values with real credentials
2. **Restart Development Server**: 
   ```bash
   npm run dev
   ```
3. **Check Console**: Ensure no auth-related errors

### Testing Steps:

1. **Visit Sign-In Page**: `http://localhost:3000/auth/signin`
2. **Test Google OAuth**:
   - Click "Continue with Google"
   - Should redirect to Google sign-in
   - After authentication, redirected back to your app
3. **Test Microsoft OAuth**:
   - Click "Continue with Microsoft"
   - Should redirect to Microsoft sign-in
   - After authentication, redirected back to your app

### Expected User Flow:

1. **User clicks OAuth button** → Redirected to provider
2. **User authenticates** → Provider redirects back with auth code
3. **NextAuth exchanges code** → Gets user info and creates session
4. **User redirected to app** → Logged in successfully

## 🐛 Common Issues & Solutions

### Google OAuth Issues:

**Error: "redirect_uri_mismatch"**
- ✅ **Fix**: Ensure redirect URI in Google Console exactly matches: `http://localhost:3000/api/auth/callback/google`

**Error: "Access blocked"**
- ✅ **Fix**: Add your domain to authorized origins in Google Console

### Microsoft OAuth Issues:

**Error: "AADSTS50011: The reply URL specified in the request does not match"**
- ✅ **Fix**: Ensure redirect URI in Azure exactly matches: `http://localhost:3000/api/auth/callback/microsoft-entra-id`

**Error: "AADSTS700016: Application not found"**
- ✅ **Fix**: Double-check MICROSOFT_CLIENT_ID in .env.local

### General Issues:

**Error: "Provider not found"**
- ✅ **Fix**: Restart development server after adding environment variables

**Session not persisting**
- ✅ **Fix**: Ensure NEXTAUTH_SECRET is set and server restarted

## 🔐 Security Best Practices

### Environment Variables:
- ✅ Never commit `.env.local` to version control
- ✅ Use different OAuth apps for development/production
- ✅ Rotate client secrets periodically

### OAuth Scopes:
- ✅ Request minimal scopes needed (email, profile)
- ✅ Google: Uses `openid email profile` (automatically configured)
- ✅ Microsoft: Uses `openid profile email User.Read`

### Production Deployment:
- ✅ Update redirect URIs for production domain
- ✅ Use secure NEXTAUTH_SECRET (32+ characters)
- ✅ Enable HTTPS in production

## 📱 Production Deployment Notes

When deploying to production:

1. **Update OAuth Redirect URIs** in both Google and Microsoft consoles
2. **Set Production Environment Variables**:
   ```bash
   NEXTAUTH_URL="https://your-production-domain.com"
   NEXTAUTH_SECRET="your-production-secret-32-chars-min"
   GOOGLE_CLIENT_ID="your-production-google-client-id"
   GOOGLE_CLIENT_SECRET="your-production-google-client-secret"
   MICROSOFT_CLIENT_ID="your-production-microsoft-client-id"
   MICROSOFT_CLIENT_SECRET="your-production-microsoft-client-secret"
   ```

3. **Test OAuth flows** on production domain

## ✅ Quick Verification Checklist

Before considering OAuth setup complete:

- [ ] Google Cloud Console: OAuth client created with correct redirect URIs
- [ ] Azure Portal: App registration created with correct redirect URIs
- [ ] Environment variables: All OAuth credentials set in `.env.local`
- [ ] Development server: Restarted after setting environment variables
- [ ] Google OAuth: Can sign in successfully
- [ ] Microsoft OAuth: Can sign in successfully
- [ ] User session: Persists after OAuth sign-in
- [ ] Sign out: Works correctly and clears session

## 🎉 Success!

Once OAuth is working, you'll have:
- ✅ **Multiple sign-in options** for better user experience
- ✅ **Enterprise compatibility** with Microsoft accounts
- ✅ **Consumer compatibility** with Google accounts
- ✅ **Production-ready authentication** system

Your users can now sign in with their existing Google or Microsoft accounts, making registration frictionless and secure! 