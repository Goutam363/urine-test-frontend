# Stage 1: Build the React app
FROM node:20-alpine AS builder

WORKDIR /urine-test-frontend

# Copy package files and install dependencies (caching optimization)
COPY package*.json ./
RUN npm install

# Copy the rest of the source code
COPY . .

# Build the app
RUN npm run build

# Stage 2: Serve the built app with nginx
FROM nginx:stable-alpine

# Copy built files from builder stage
COPY --from=builder /urine-test-frontend/dist /usr/share/nginx/html

# Expose port 80 to access the app
EXPOSE 80

# Start nginx
CMD ["nginx", "-g", "daemon off;"]