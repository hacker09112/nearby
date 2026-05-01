# Multi-stage Dockerfile for Back4App deployment
# Build stage - for installing dependencies
FROM node:18-alpine AS builder

# Set working directory
WORKDIR /app

# Copy package files first (for better caching)
COPY package*.json ./

# Install production dependencies only
RUN npm ci --only=production

# Production stage
FROM node:18-alpine

# Set working directory
WORKDIR /app

# Copy node_modules from builder
COPY --from=builder /app/node_modules ./node_modules

# Copy all source files
COPY . .

# Set environment variables for production
ENV PORT = 8080
ENV MONGO_URL =mongodb+srv://hammadp5087:eocf34rP8AnF7P5I@cluster0.sgh2omq.mongodb.net/ChatMe?retryWrites=true&w=majority&appName=Cluster0
ENV RATE_LIMIT_WINDOW=15m
ENV RATE_LIMIT_MAX=100
ENV ADMIN_EMAIL=hammadp5087@gmail.com
ENV COOKIE_EXPIRE=7
ENV JWT_EXPIRE=7d
ENV JWT_SECRET_KEY=akjshdkjhsakjdhsaasdsadsadsadasdsdkjdhkjsahdkjsa
ENV SMTP_HOST=smtp.gmail.com
ENV SMTP_PORT=465
ENV SMTP_USER=hammadp5087@gmail.com
ENV SMTP_PASS=kywn hgzt rmjw prhn
ENV MAIL_FROM="<hammadp5087@gmail.com>"
ENV FRONTEND_URL=http://localhost:8080
ENV NODE_ENV=production
ENV CLOUDINARY_CLOUD_NAME=djxntwnfu
ENV CLOUDINARY_API_KEY=367997932231336
ENV CLOUDINARY_API_SECRET=pwwT_AkiIckkiAm72yVfluvfzK8



# Create non-root user for security (optional but recommended)
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

# Switch to non-root user
USER nodejs

# Expose port 8080 (Back4App requirement)
EXPOSE 8080

# Start the server
CMD ["node", "server.js"]
