# Back4app Deployment TODO

## Plan Summary

Based on the analysis of the current project, here are the required adjustments for Back4app deployment:

### Changes Required:

1. **server.js** - Update the server to use Back4app's PORT environment variable
   - Back4app provides `process.env.PORT` for deployment
   - Already binds to `0.0.0.0` which is correct

2. **index.js** - Add Back4app deployment URLs to CORS allowedOrigins
   - Add Back4app app domains (e.g., `https://yourapp.back4app.io`)
   - Allow production origins

3. **socket/socketHandler.js** - Add Back4app URLs to Socket.io CORS configuration
   - Add Back4app domains to Socket.io CORS origins
   - This is critical for real-time functionality

4. **.env** - Review and document required environment variables
   - MONGO_URL (database connection)
   - SMTP settings for email
   - JWT_SECRET_KEY
   - Other app-specific configs

### Implementation Order:
1. Edit server.js (if needed for PORT handling)
2. Edit index.js (CORS)
3. Edit socket/socketHandler.js (Socket.io CORS)
4. Create/update .env.example

### Followup Steps:
1. Test deployment locally with production-like settings
2. Push to your repository
3. Deploy on Back4app dashboard
4. Configure environment variables in Back4app dashboard
5. Test with actual deployed URLs

---

## Implementation Progress

- [x] Edit server.js (check PORT config)
- [x] Edit index.js (add Back4app CORS origins)
- [x] Edit socket/socketHandler.js (add Back4app CORS origins)
- [x] Review .env configuration
